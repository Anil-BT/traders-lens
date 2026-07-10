"use client";

import Link from "next/link";
import { Download, Upload, RefreshCw, Trash2, Cloud } from "lucide-react";
import { useRef } from "react";
import { useTrades } from "@/context/TradesContext";
import { TradeTable } from "@/components/trades/TradeTable";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { TRADE_TYPE_LABELS, type TradeType } from "@/lib/types";
import { formatCurrency, formatPct } from "@/lib/format";

export default function TradesPage() {
  const {
    filtered,
    filteredMetrics,
    filters,
    setFilters,
    removeTrade,
    exportJson,
    importJson,
    loadDemo,
    clearAll,
    migrateLocalToCloud,
    storageMode,
    loading,
  } = useTrades();
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleExport() {
    const json = await exportJson();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `traders-lens-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleImport(file: File) {
    const text = await file.text();
    const n = await importJson(text);
    alert(`Imported ${n} trades`);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh] text-sm text-[var(--text-secondary)]">
        Loading trades…
      </div>
    );
  }

  return (
    <div className="space-y-8 fade-in">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="page-title">Trades</h1>
          <p className="page-subtitle">
            {filtered.length} shown ·{" "}
            <span
              className={
                filteredMetrics.totalPnl >= 0 ? "pnl-profit" : "pnl-loss"
              }
            >
              {formatCurrency(filteredMetrics.totalPnl)}
            </span>{" "}
            · {formatPct(filteredMetrics.winRate)} win rate
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleExport}>
            <Download className="h-3.5 w-3.5" />
            Export
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => fileRef.current?.click()}
          >
            <Upload className="h-3.5 w-3.5" />
            Import
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleImport(f);
              e.target.value = "";
            }}
          />
          <Link href="/trades/new" className="btn btn-primary btn-sm">
            Log trade
          </Link>
        </div>
      </header>

      {/* Filters */}
      <div className="card p-4 flex flex-col sm:flex-row flex-wrap gap-3 items-stretch sm:items-center">
        <div className="segmented">
          <button
            type="button"
            className={!filters.tradeType || filters.tradeType === "all" ? "active" : ""}
            onClick={() => setFilters((f) => ({ ...f, tradeType: "all" }))}
          >
            All
          </button>
          {(Object.keys(TRADE_TYPE_LABELS) as TradeType[]).map((t) => (
            <button
              key={t}
              type="button"
              className={filters.tradeType === t ? "active" : ""}
              onClick={() => setFilters((f) => ({ ...f, tradeType: t }))}
            >
              {TRADE_TYPE_LABELS[t]}
            </button>
          ))}
        </div>

        <select
          className="select sm:w-36"
          value={filters.direction || "all"}
          onChange={(e) =>
            setFilters((f) => ({
              ...f,
              direction: e.target.value as "all" | "long" | "short",
            }))
          }
        >
          <option value="all">All sides</option>
          <option value="long">Long</option>
          <option value="short">Short</option>
        </select>

        <select
          className="select sm:w-36"
          value={filters.status || "all"}
          onChange={(e) =>
            setFilters((f) => ({
              ...f,
              status: e.target.value as "all" | "open" | "closed",
            }))
          }
        >
          <option value="all">All status</option>
          <option value="closed">Closed</option>
          <option value="open">Open</option>
        </select>

        <input
          className="input sm:flex-1 sm:min-w-[160px]"
          placeholder="Search symbol, setup, notes…"
          value={filters.search || ""}
          onChange={(e) =>
            setFilters((f) => ({ ...f, search: e.target.value }))
          }
        />
      </div>

      <TradeTable trades={filtered} onDelete={removeTrade} />

      <section className="card-flat p-5">
        <SectionHeader
          title="Data"
          description={
            storageMode === "firestore"
              ? "Trades sync to Firebase (your account only)"
              : "Trades stored in this browser (IndexedDB)"
          }
        />
        <div className="flex flex-wrap gap-2">
          {storageMode === "firestore" && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={async () => {
                try {
                  const n = await migrateLocalToCloud();
                  alert(
                    n
                      ? `Migrated ${n} local trade(s) into your cloud journal.`
                      : "No local trades found to migrate."
                  );
                } catch (e) {
                  alert(e instanceof Error ? e.message : "Migration failed");
                }
              }}
            >
              <Cloud className="h-3.5 w-3.5" />
              Migrate local → cloud
            </button>
          )}
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={async () => {
              if (confirm("Replace all trades with demo data?")) {
                await loadDemo();
              }
            }}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Load demo data
          </button>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={async () => {
              if (
                confirm(
                  "Delete ALL trades permanently? This cannot be undone."
                )
              ) {
                await clearAll();
              }
            }}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear all
          </button>
        </div>
      </section>
    </div>
  );
}
