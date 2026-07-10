import {
  endOfMonth,
  endOfYear,
  format,
  startOfMonth,
  startOfYear,
  subDays,
} from "date-fns";
import type { DateRangeFilter } from "./types";

export type DatePreset =
  | "all"
  | "today"
  | "7d"
  | "30d"
  | "90d"
  | "mtd"
  | "ytd"
  | "custom";

export const DATE_PRESETS: { id: DatePreset; label: string }[] = [
  { id: "all", label: "All time" },
  { id: "today", label: "Today" },
  { id: "7d", label: "7D" },
  { id: "30d", label: "30D" },
  { id: "90d", label: "90D" },
  { id: "mtd", label: "MTD" },
  { id: "ytd", label: "YTD" },
  { id: "custom", label: "Custom" },
];

export function resolveDateRange(
  preset: DatePreset,
  custom?: DateRangeFilter
): DateRangeFilter {
  const now = new Date();
  const day = (d: Date) => format(d, "yyyy-MM-dd");

  switch (preset) {
    case "today":
      return { from: day(now), to: day(now) };
    case "7d":
      return { from: day(subDays(now, 6)), to: day(now) };
    case "30d":
      return { from: day(subDays(now, 29)), to: day(now) };
    case "90d":
      return { from: day(subDays(now, 89)), to: day(now) };
    case "mtd":
      return { from: day(startOfMonth(now)), to: day(endOfMonth(now)) };
    case "ytd":
      return { from: day(startOfYear(now)), to: day(endOfYear(now)) };
    case "custom":
      return {
        from: custom?.from || undefined,
        to: custom?.to || undefined,
      };
    case "all":
    default:
      return {};
  }
}

export function formatRangeLabel(
  preset: DatePreset,
  range: DateRangeFilter
): string {
  if (preset === "all" || (!range.from && !range.to)) return "All time";
  if (range.from && range.to && range.from === range.to) return range.from;
  if (range.from && range.to) return `${range.from} → ${range.to}`;
  if (range.from) return `From ${range.from}`;
  if (range.to) return `Until ${range.to}`;
  return "Custom";
}

/** Compare trade activity day (exit if closed, else entry) to yyyy-MM-dd range. */
export function tradeActivityDay(isoEntry: string, isoExit?: string): string {
  const iso = isoExit || isoEntry;
  return iso.slice(0, 10);
}

export function isInDateRange(
  activityDay: string,
  range?: DateRangeFilter
): boolean {
  if (!range?.from && !range?.to) return true;
  if (range.from && activityDay < range.from) return false;
  if (range.to && activityDay > range.to) return false;
  return true;
}

