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
import { useAuth } from "@/context/AuthContext";
import { isFirebaseConfigured } from "@/lib/firebase";

interface TradesContextValue {
  trades: ComputedTrade[];
  rangeTrades: ComputedTrade[];
  loading: boolean;
  /** Always Firestore when signed in; none when signed out. */
  storageMode: "firestore" | "none";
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
}

const TradesContext = createContext<TradesContextValue | null>(null);

function requireUser(user: { uid: string } | null): asserts user is { uid: string } {
  if (!user) {
    throw new Error("Sign in required to manage trades");
  }
  if (!isFirebaseConfigured()) {
    throw new Error("Firebase is not configured");
  }
}

export function TradesProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const [trades, setTrades] = useState<ComputedTrade[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<TradeFilters>({
    tradeType: "all",
    direction: "all",
    status: "all",
  });
  const [datePreset, setDatePreset] = useState<DatePreset>("all");
  const [customRange, setCustomRange] = useState<DateRangeFilter>({});

  const storageMode: "firestore" | "none" = user ? "firestore" : "none";

  const dateRange = useMemo(
    () => resolveDateRange(datePreset, customRange),
    [datePreset, customRange]
  );

  const refresh = useCallback(async () => {
    if (!user || !isFirebaseConfigured()) {
      setTrades([]);
      return;
    }
    const raw = await firestoreGetTrades(user.uid);
    setTrades(enrichTrades(raw));
  }, [user]);

  useEffect(() => {
    if (authLoading) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        if (!cancelled) await refresh();
      } catch (err) {
        console.error("Failed to load trades from Firestore", err);
        if (!cancelled) setTrades([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authLoading, user?.uid, refresh]);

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
      requireUser(user);
      await firestoreAddTrade(user.uid, input);
      await refresh();
    },
    [user, refresh]
  );

  const editTrade = useCallback(
    async (id: string, input: Partial<TradeInput>) => {
      requireUser(user);
      const existing = trades.find((t) => t.id === id);
      if (!existing) throw new Error("Trade not found");
      await firestoreUpdateTrade(user.uid, id, input, existing);
      await refresh();
    },
    [user, trades, refresh]
  );

  const removeTrade = useCallback(
    async (id: string) => {
      requireUser(user);
      // Optimistic UI remove
      setTrades((prev) => prev.filter((t) => t.id !== id));
      try {
        await firestoreDeleteTrade(user.uid, id);
        // Reload from server to confirm
        await refresh();
      } catch (err) {
        // Restore list if delete failed
        await refresh();
        throw err;
      }
    },
    [user, refresh]
  );

  const exportJson = useCallback(async () => {
    requireUser(user);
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
  }, [user]);

  const importJson = useCallback(
    async (json: string) => {
      requireUser(user);
      const data = JSON.parse(json);
      const list: Trade[] = data.trades ?? data;
      if (!Array.isArray(list)) throw new Error("Invalid import file");
      const n = await firestoreBulkUpsert(user.uid, list);
      await refresh();
      return n;
    },
    [user, refresh]
  );

  const clearAll = useCallback(async () => {
    requireUser(user);
    setTrades([]);
    await firestoreClearTrades(user.uid);
    await refresh();
  }, [user, refresh]);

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
