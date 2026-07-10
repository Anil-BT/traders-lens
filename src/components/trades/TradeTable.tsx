"use client";

import Link from "next/link";
import { Trash2 } from "lucide-react";
import type { ComputedTrade } from "@/lib/types";
import { TRADE_TYPE_LABELS } from "@/lib/types";
import {
  formatCurrency,
  formatDate,
  formatHoldTime,
  formatR,
  clsx,
  pnlTone,
} from "@/lib/format";

export function TradeTable({
  trades,
  onDelete,
}: {
  trades: ComputedTrade[];
  onDelete?: (id: string) => void | Promise<void>;
}) {
  if (!trades.length) {
    return (
      <div className="empty-state card">
        <h3>No trades match</h3>
        <p className="text-sm">Try adjusting filters or log a new trade.</p>
        <Link href="/trades/new" className="btn btn-primary mt-4">
          Log trade
        </Link>
      </div>
    );
  }

  return (
    <div className="card overflow-hidden">
      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>Symbol</th>
              <th>Type</th>
              <th>Side</th>
              <th>Strike</th>
              <th>Entry</th>
              <th>Exit</th>
              <th>Setup</th>
              <th>Hold</th>
              <th>R</th>
              <th className="text-right!">P&L</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {trades.map((t) => {
              const tone = pnlTone(t.pnl);
              return (
                <tr key={t.id}>
                  <td>
                    <Link
                      href={`/trades/${t.id}`}
                      className="font-semibold tracking-tight hover:underline"
                    >
                      {t.symbol}
                    </Link>
                    {t.status === "open" && (
                      <span className="badge badge-open ml-2">Open</span>
                    )}
                  </td>
                  <td>
                    <span className={`badge badge-${t.tradeType}`}>
                      {TRADE_TYPE_LABELS[t.tradeType]}
                    </span>
                  </td>
                  <td>
                    <span className={`badge badge-${t.direction}`}>
                      {t.direction}
                    </span>
                  </td>
                  <td className="tabular-nums text-[var(--text-secondary)]">
                    {t.strikePrice != null ? t.strikePrice.toLocaleString("en-IN") : "—"}
                  </td>
                  <td>
                    <div className="tabular-nums">{t.entryPrice.toFixed(2)}</div>
                    <div className="text-xs text-[var(--text-tertiary)]">
                      {formatDate(t.entryDate, "MMM d")}
                    </div>
                  </td>
                  <td>
                    {t.exitPrice != null ? (
                      <>
                        <div className="tabular-nums">{t.exitPrice.toFixed(2)}</div>
                        <div className="text-xs text-[var(--text-tertiary)]">
                          {formatDate(t.exitDate, "MMM d")}
                        </div>
                      </>
                    ) : (
                      <span className="text-[var(--text-tertiary)]">—</span>
                    )}
                  </td>
                  <td className="text-[var(--text-secondary)]">
                    {t.setup || "—"}
                  </td>
                  <td className="text-[var(--text-secondary)]">
                    {formatHoldTime(t.holdHours)}
                  </td>
                  <td
                    className={clsx(
                      "tabular-nums",
                      t.rMultiple != null && t.rMultiple > 0 && "pnl-profit",
                      t.rMultiple != null && t.rMultiple < 0 && "pnl-loss"
                    )}
                  >
                    {formatR(t.rMultiple)}
                  </td>
                  <td
                    className={clsx(
                      "text-right font-semibold tabular-nums",
                      tone === "profit" && "pnl-profit",
                      tone === "loss" && "pnl-loss"
                    )}
                  >
                    {formatCurrency(t.pnl)}
                  </td>
                  <td className="text-right">
                    {onDelete && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon"
                        onClick={async () => {
                          if (!confirm(`Delete ${t.symbol} trade?`)) return;
                          try {
                            await onDelete(t.id);
                          } catch (e) {
                            console.error(e);
                            alert(
                              e instanceof Error
                                ? `Delete failed: ${e.message}`
                                : "Delete failed. Check Firestore rules / console."
                            );
                          }
                        }}
                        aria-label="Delete trade"
                      >
                        <Trash2 className="h-3.5 w-3.5 text-[var(--text-tertiary)]" />
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
