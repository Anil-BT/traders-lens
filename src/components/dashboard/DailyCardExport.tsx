"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { Download, ImageIcon } from "lucide-react";
import type { ComputedTrade } from "@/lib/types";
import { daySummary } from "@/lib/metrics";
import { downloadDailyTradeCard } from "@/lib/daily-card";
import { formatCurrency, clsx } from "@/lib/format";
import { useAuth } from "@/context/AuthContext";

export function DailyCardExport({ trades }: { trades: ComputedTrade[] }) {
  const { displayName } = useAuth();
  const [date, setDate] = useState(() => format(new Date(), "yyyy-MM-dd"));

  const summary = useMemo(() => daySummary(trades, date), [trades, date]);

  return (
    <div className="card p-5 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight flex items-center gap-2">
            <ImageIcon className="h-4 w-4 text-[var(--text-tertiary)]" />
            Daily trade card
          </h2>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            PNG includes your name, strike, side, entry, exit & P&L ·{" "}
            <Link href="/profile" className="text-[var(--accent)] hover:underline">
              Edit name
            </Link>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            className="input sm:w-auto"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={!summary.count}
            onClick={() =>
              downloadDailyTradeCard(date, summary.trades, {
                traderName: displayName,
              })
            }
          >
            <Download className="h-3.5 w-3.5" />
            Download PNG
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-4 text-sm border-t border-[var(--border)] pt-4">
        <div>
          <p className="metric-label">Report for</p>
          <p className="font-semibold mt-0.5">{displayName}</p>
        </div>
        <div>
          <p className="metric-label">Trades</p>
          <p className="font-semibold tabular-nums mt-0.5">{summary.count}</p>
        </div>
        <div>
          <p className="metric-label">Day P&L</p>
          <p
            className={clsx(
              "font-semibold tabular-nums mt-0.5",
              summary.pnl > 0 && "pnl-profit",
              summary.pnl < 0 && "pnl-loss"
            )}
          >
            {formatCurrency(summary.pnl)}
          </p>
        </div>
        <div>
          <p className="metric-label">W / L</p>
          <p className="font-semibold tabular-nums mt-0.5">
            {summary.winners} / {summary.losers}
          </p>
        </div>
      </div>

      {summary.count > 0 ? (
        <div className="table-wrap rounded-xl border border-[var(--border)] overflow-hidden">
          <table className="data">
            <thead>
              <tr>
                <th>Symbol</th>
                <th>Side</th>
                <th>Strike</th>
                <th>Entry</th>
                <th>Exit</th>
                <th className="text-right!">P&L</th>
              </tr>
            </thead>
            <tbody>
              {summary.trades.map((t) => (
                <tr key={t.id}>
                  <td className="font-semibold">{t.symbol}</td>
                  <td>
                    <span className={`badge badge-${t.direction}`}>
                      {t.direction}
                    </span>
                  </td>
                  <td className="tabular-nums text-[var(--text-secondary)]">
                    {t.strikePrice != null
                      ? t.strikePrice.toLocaleString("en-IN")
                      : "—"}
                  </td>
                  <td className="tabular-nums">{t.entryPrice.toFixed(2)}</td>
                  <td className="tabular-nums">
                    {t.exitPrice != null ? t.exitPrice.toFixed(2) : "—"}
                  </td>
                  <td
                    className={clsx(
                      "text-right font-semibold tabular-nums",
                      (t.pnl ?? 0) > 0 && "pnl-profit",
                      (t.pnl ?? 0) < 0 && "pnl-loss"
                    )}
                  >
                    {formatCurrency(t.pnl)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-sm text-[var(--text-tertiary)]">
          No closed trades on this date. Pick another day or close some trades.
        </p>
      )}
    </div>
  );
}
