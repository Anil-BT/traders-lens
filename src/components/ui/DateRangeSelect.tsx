"use client";

import { CalendarRange } from "lucide-react";
import { useTrades } from "@/context/TradesContext";
import {
  DATE_PRESETS,
  formatRangeLabel,
  type DatePreset,
} from "@/lib/date-range";

export function DateRangeSelect() {
  const {
    datePreset,
    setDatePreset,
    customRange,
    setCustomRange,
    dateRange,
  } = useTrades();

  return (
    <div className="flex items-center gap-1.5 min-w-0">
      <label className="sr-only" htmlFor="date-range-preset">
        Time range
      </label>
      <span className="hidden lg:inline text-[var(--text-tertiary)]">
        <CalendarRange className="h-3.5 w-3.5" />
      </span>
      <select
        id="date-range-preset"
        className="select !py-1.5 !px-2.5 !pr-8 !text-xs !rounded-full !w-auto min-w-[7.5rem] max-w-[9rem] bg-[var(--bg-inset)] border-[var(--border)]"
        value={datePreset}
        onChange={(e) => setDatePreset(e.target.value as DatePreset)}
        title={`Time range · ${formatRangeLabel(datePreset, dateRange)}`}
      >
        {DATE_PRESETS.map((p) => (
          <option key={p.id} value={p.id}>
            {p.label}
          </option>
        ))}
      </select>

      {datePreset === "custom" && (
        <div className="flex items-center gap-1">
          <input
            type="date"
            className="input !py-1 !px-1.5 !text-[0.7rem] !w-[7.25rem] !rounded-lg"
            value={customRange.from || ""}
            onChange={(e) =>
              setCustomRange((r) => ({ ...r, from: e.target.value }))
            }
            aria-label="From date"
          />
          <span className="text-[var(--text-tertiary)] text-[0.65rem]">–</span>
          <input
            type="date"
            className="input !py-1 !px-1.5 !text-[0.7rem] !w-[7.25rem] !rounded-lg"
            value={customRange.to || ""}
            onChange={(e) =>
              setCustomRange((r) => ({ ...r, to: e.target.value }))
            }
            aria-label="To date"
          />
        </div>
      )}
    </div>
  );
}
