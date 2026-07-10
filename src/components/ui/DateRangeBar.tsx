"use client";

import { useTrades } from "@/context/TradesContext";
import { DATE_PRESETS, formatRangeLabel } from "@/lib/date-range";
import { clsx } from "@/lib/format";

export function DateRangeBar() {
  const {
    datePreset,
    setDatePreset,
    customRange,
    setCustomRange,
    dateRange,
  } = useTrades();

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pb-4 border-b border-[var(--border)]">
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
          Time range
        </p>
        <p className="text-sm text-[var(--text-secondary)] mt-0.5 truncate">
          Metrics · {formatRangeLabel(datePreset, dateRange)}
        </p>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-2 min-w-0">
        <div className="segmented flex! flex-wrap">
          {DATE_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={clsx(datePreset === p.id && "active")}
              onClick={() => setDatePreset(p.id)}
            >
              {p.label}
            </button>
          ))}
        </div>

        {datePreset === "custom" && (
          <div className="flex items-center gap-2">
            <input
              type="date"
              className="input !py-1.5 !px-2 !text-sm sm:w-[140px]"
              value={customRange.from || ""}
              onChange={(e) =>
                setCustomRange((r) => ({ ...r, from: e.target.value }))
              }
              aria-label="From date"
            />
            <span className="text-[var(--text-tertiary)] text-xs">to</span>
            <input
              type="date"
              className="input !py-1.5 !px-2 !text-sm sm:w-[140px]"
              value={customRange.to || ""}
              onChange={(e) =>
                setCustomRange((r) => ({ ...r, to: e.target.value }))
              }
              aria-label="To date"
            />
          </div>
        )}
      </div>
    </div>
  );
}
