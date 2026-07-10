"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  addTrade as localAdd,
  deleteTrade as localDelete,
  getAllTrades as localGetAll,
  updateTrade as localUpdate,
  exportTradesJson as localExport,
  importTradesJson as localImport,
  clearAllTrades as localClear,
} from "@/lib/db";
import {
  firestoreAddTrade,
  firestoreBulkUpsert,
  firestoreClearTrades,
  firestoreDeleteTrade,
  firestoreGetTrades,
  firestoreUpdateTrade,
} from "@/lib/firestore-trades";
import {
  computeMetrics,
  enrichTrades,
  filterTrades,
} from "@/lib/metrics";
import {
  resolveDateRange,
  type DatePreset,
} from "@/lib/date-range";
import type {
  ComputedTrade,
  DateRangeFilter,
  PerformanceMetrics,
  Trade,
  TradeFilters,
  TradeInput,
} from "@/lib/types";
import { useAuth, useStorageMode } from "@/context/AuthContext";

interface TradesContextValue {
  trades: ComputedTrade[];
  /** Trades within the global time range (all other filters off). */
  rangeTrades: ComputedTrade[];
  loading: boolean;
  storageMode: "firestore" | "local";
  metrics: PerformanceMetrics;
  filters: TradeFilters;
  setFilters: (f: TradeFilters | ((prev: TradeFilters) => TradeFilters)) => void;
  filtered: ComputedTrade[];
  filteredMetrics: PerformanceMetrics;
  datePreset: DatePreset;
  setDatePreset: (p: DatePreset) => void;
  customRange: DateRangeFilter;
  setCustomRange: (
    r: DateRangeFilter | ((prev: DateRangeFilter) => DateRangeFilter)
  ) => void;
  dateRange: DateRangeFilter;
  refresh: () => Promise<void>;
  createTrade: (input: TradeInput) => Promise<void>;
  editTrade: (id: string, input: Partial<TradeInput>) => Promise<void>;
  removeTrade: (id: string) => Promise<void>;
  exportJson: () => Promise<string>;
  importJson: (json: string) => Promise<number>;
  clearAll: () => Promise<void>;
  migrateLocalToCloud: () => Promise<number>;
}

const TradesContext = createContext<TradesContextValue | null>(null);

export function TradesProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const storageMode = useStorageMode();
  const [trades, setTrades] = useState<ComputedTrade[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<TradeFilters>({
    tradeType: "all",
    direction: "all",
    status: "all",
  });
  const [datePreset, setDatePreset] = useState<DatePreset>("all");
  const [customRange, setCustomRange] = useState<DateRangeFilter>({});

  const dateRange = useMemo(
    () => resolveDateRange(datePreset, customRange),
    [datePreset, customRange]
  );

  const refresh = useCallback(async () => {
    let raw: Trade[] = [];
    if (storageMode === "firestore" && user) {
      // 1) Cloud trades for this account
      raw = await firestoreGetTrades(user.uid);

      // 2) Pull any local / legacy browser trades into the cloud
      //    (covers rename pulse-journal → traders-lens + first sign-in)
      try {
        const local = await localGetAll();
        if (local.length > 0) {
          const cloudIds = new Set(raw.map((t) => t.id));
          const missing = local.filter((t) => !cloudIds.has(t.id));
          if (missing.length > 0) {
            await firestoreBulkUpsert(user.uid, missing);
            raw = await firestoreGetTrades(user.uid);
            console.info(
              `Traders Lens: synced ${missing.length} local trade(s) to cloud`
            );
          }
        }
      } catch (syncErr) {
        console.warn("Local→cloud sync skipped:", syncErr);
      }
    } else {
      raw = await localGetAll();
    }
    setTrades(enrichTrades(raw));
  }, [storageMode, user]);

  useEffect(() => {
    if (authLoading) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        if (!cancelled) await refresh();
      } catch (err) {
        console.error("Failed to load trades", err);
        if (!cancelled) setTrades([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authLoading, storageMode, user?.uid, refresh]);

  // Global time range applies to all metrics / charts / lists
  const rangeTrades = useMemo(
    () => filterTrades(trades, { range: dateRange }),
    [trades, dateRange]
  );
  const metrics = useMemo(() => computeMetrics(rangeTrades), [rangeTrades]);
  const filtered = useMemo(
    () => filterTrades(trades, { ...filters, range: dateRange }),
    [trades, filters, dateRange]
  );
  const filteredMetrics = useMemo(() => computeMetrics(filtered), [filtered]);

  const createTrade = useCallback(
    async (input: TradeInput) => {
      if (storageMode === "firestore" && user) {
        await firestoreAddTrade(user.uid, input);
      } else {
        await localAdd(input);
      }
      await refresh();
    },
    [storageMode, user, refresh]
  );

  const editTrade = useCallback(
    async (id: string, input: Partial<TradeInput>) => {
      if (storageMode === "firestore" && user) {
        const existing = trades.find((t) => t.id === id);
        if (!existing) throw new Error("Trade not found");
        await firestoreUpdateTrade(user.uid, id, input, existing);
      } else {
        await localUpdate(id, input);
      }
      await refresh();
    },
    [storageMode, user, trades, refresh]
  );

  const removeTrade = useCallback(
    async (id: string) => {
      if (storageMode === "firestore" && user) {
        await firestoreDeleteTrade(user.uid, id);
      } else {
        await localDelete(id);
      }
      await refresh();
    },
    [storageMode, user, refresh]
  );

  const exportJson = useCallback(async () => {
    if (storageMode === "firestore" && user) {
      const list = await firestoreGetTrades(user.uid);
      return JSON.stringify(
        {
          version: 1,
          source: "firestore",
          exportedAt: new Date().toISOString(),
          trades: list,
        },
        null,
        2
      );
    }
    return localExport();
  }, [storageMode, user]);

  const importJson = useCallback(
    async (json: string) => {
      const data = JSON.parse(json);
      const list: Trade[] = data.trades ?? data;
      if (!Array.isArray(list)) throw new Error("Invalid import file");

      if (storageMode === "firestore" && user) {
        const n = await firestoreBulkUpsert(user.uid, list);
        await refresh();
        return n;
      }
      const n = await localImport(json);
      await refresh();
      return n;
    },
    [storageMode, user, refresh]
  );

  const clearAll = useCallback(async () => {
    // Always clear browser storage first so refresh() cannot re-upload
    // local/legacy trades back into Firestore.
    await localClear();
    if (storageMode === "firestore" && user) {
      await firestoreClearTrades(user.uid);
    }
    setTrades([]);
    await refresh();
  }, [storageMode, user, refresh]);

  const migrateLocalToCloud = useCallback(async () => {
    if (!user || storageMode !== "firestore") {
      throw new Error("Sign in to migrate trades to the cloud");
    }
    const local = await localGetAll();
    if (!local.length) return 0;
    const n = await firestoreBulkUpsert(user.uid, local);
    await refresh();
    return n;
  }, [user, storageMode, refresh]);

  const value = useMemo(
    () => ({
      trades,
      rangeTrades,
      loading: loading || authLoading,
      storageMode,
      metrics,
      filters,
      setFilters,
      filtered,
      filteredMetrics,
      datePreset,
      setDatePreset,
      customRange,
      setCustomRange,
      dateRange,
      refresh,
      createTrade,
      editTrade,
      removeTrade,
      exportJson,
      importJson,
      clearAll,
      migrateLocalToCloud,
    }),
    [
      trades,
      rangeTrades,
      loading,
      authLoading,
      storageMode,
      metrics,
      filters,
      filtered,
      filteredMetrics,
      datePreset,
      customRange,
      dateRange,
      refresh,
      createTrade,
      editTrade,
      removeTrade,
      exportJson,
      importJson,
      clearAll,
      migrateLocalToCloud,
    ]
  );

  return (
    <TradesContext.Provider value={value}>{children}</TradesContext.Provider>
  );
}

export function useTrades() {
  const ctx = useContext(TradesContext);
  if (!ctx) throw new Error("useTrades must be used within TradesProvider");
  return ctx;
}
