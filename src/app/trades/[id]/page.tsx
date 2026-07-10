"use client";

import { use, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Pencil, Trash2, ArrowLeft } from "lucide-react";
import { useTrades } from "@/context/TradesContext";
import { TradeForm } from "@/components/trades/TradeForm";
import { TRADE_TYPE_LABELS } from "@/lib/types";
import {
  formatCurrency,
  formatDateTime,
  formatHoldTime,
  formatR,
  formatNumber,
  clsx,
  pnlTone,
} from "@/lib/format";
import { useState } from "react";

export default function TradeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { trades, removeTrade, loading } = useTrades();
  const [editing, setEditing] = useState(false);

  const trade = useMemo(
    () => trades.find((t) => t.id === id),
    [trades, id]
  );

  if (loading) {
    return (
      <div className="text-sm text-[var(--text-secondary)] py-20 text-center">
        Loading…
      </div>
    );
  }

  if (!trade) {
    return (
      <div className="empty-state card">
        <h3>Trade not found</h3>
        <p className="text-sm">It may have been deleted.</p>
        <Link href="/trades" className="btn btn-primary mt-4">
          Back to trades
        </Link>
      </div>
    );
  }

  if (editing) {
    return (
      <div className="space-y-8 fade-in">
        <header className="flex items-center gap-3">
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={() => setEditing(false)}
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="page-title">Edit {trade.symbol}</h1>
            <p className="page-subtitle">Update execution details</p>
          </div>
        </header>
        <TradeForm
          initial={trade}
          mode="edit"
          onSuccess={() => setEditing(false)}
        />
      </div>
    );
  }

  const tone = pnlTone(trade.pnl);

  return (
    <div className="space-y-8 fade-in max-w-3xl">
      <header className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <Link
            href="/trades"
            className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text)] mb-3"
          >
            <ArrowLeft className="h-3 w-3" /> All trades
          </Link>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="page-title">{trade.symbol}</h1>
            <span className={`badge badge-${trade.direction}`}>
              {trade.direction}
            </span>
            <span className={`badge badge-${trade.tradeType}`}>
              {TRADE_TYPE_LABELS[trade.tradeType]}
            </span>
            {trade.status === "open" && (
              <span className="badge badge-open">Open</span>
            )}
          </div>
          <p
            className={clsx(
              "text-3xl font-semibold tracking-tight mt-3 tabular-nums",
              tone === "profit" && "pnl-profit",
              tone === "loss" && "pnl-loss"
            )}
          >
            {formatCurrency(trade.pnl)}
            {trade.rMultiple != null && (
              <span className="text-lg ml-3 opacity-80">
                {formatR(trade.rMultiple)}
              </span>
            )}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setEditing(true)}
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </button>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={async () => {
              if (!confirm("Delete this trade from Firebase?")) return;
              try {
                await removeTrade(trade.id);
                router.push("/trades");
              } catch (e) {
                alert(
                  e instanceof Error
                    ? `Delete failed: ${e.message}`
                    : "Delete failed"
                );
              }
            }}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </button>
        </div>
      </header>

      <section className="card p-6 grid grid-cols-2 sm:grid-cols-3 gap-6">
        <Stat
          label="Strike"
          value={
            trade.strikePrice != null
              ? trade.strikePrice.toLocaleString("en-IN")
              : "—"
          }
        />
        <Stat label="Entry premium" value={formatNumber(trade.entryPrice)} sub={formatDateTime(trade.entryDate)} />
        <Stat
          label="Exit premium"
          value={trade.exitPrice != null ? formatNumber(trade.exitPrice) : "—"}
          sub={formatDateTime(trade.exitDate)}
        />
        <Stat label="Quantity" value={String(trade.quantity)} />
        <Stat label="Hold time" value={formatHoldTime(trade.holdHours)} />
        <Stat
          label="Stop"
          value={trade.stopLoss != null ? formatNumber(trade.stopLoss) : "—"}
        />
        <Stat
          label="Target"
          value={
            trade.takeProfit != null ? formatNumber(trade.takeProfit) : "—"
          }
        />
        <Stat
          label="Planned R:R"
          value={
            trade.riskRewardPlanned != null
              ? `1 : ${trade.riskRewardPlanned.toFixed(2)}`
              : "—"
          }
        />
        <Stat
          label="Risk (1R)"
          value={
            trade.riskAmount != null
              ? formatCurrency(trade.riskAmount, { signed: false })
              : "—"
          }
        />
        <Stat
          label="Fees"
          value={formatCurrency(trade.fees, { signed: false })}
        />
      </section>

      <section className="card p-6 space-y-4">
        <h2 className="text-base font-semibold tracking-tight">Context</h2>
        <div className="grid gap-4 text-sm">
          <Row label="Setup" value={trade.setup || "—"} />
          <Row
            label="Emotion"
            value={
              trade.emotion
                ? trade.emotion.charAt(0).toUpperCase() + trade.emotion.slice(1)
                : "—"
            }
          />
          <Row
            label="Tags"
            value={trade.tags.length ? trade.tags.join(", ") : "—"}
          />
          {trade.thesis && (
            <div>
              <p className="label">Thesis</p>
              <p className="text-[var(--text-secondary)] leading-relaxed whitespace-pre-wrap">
                {trade.thesis}
              </p>
            </div>
          )}
          {trade.notes && (
            <div>
              <p className="label">Notes</p>
              <p className="text-[var(--text-secondary)] leading-relaxed whitespace-pre-wrap">
                {trade.notes}
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function Stat({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div>
      <p className="metric-label">{label}</p>
      <p className="mt-1 font-semibold tracking-tight tabular-nums">{value}</p>
      {sub && sub !== "—" && (
        <p className="text-xs text-[var(--text-tertiary)] mt-0.5">{sub}</p>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-[var(--border)] pb-3">
      <span className="text-[var(--text-tertiary)]">{label}</span>
      <span className="font-medium text-right">{value}</span>
    </div>
  );
}
