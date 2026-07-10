import { format, formatDistanceStrict, parseISO, isValid } from "date-fns";

/** Indian Rupee symbol */
export const CURRENCY_SYMBOL = "₹";

/**
 * Format money in INR.
 * Negatives: `-₹1.00` (never `-₹-1` or `-$-1`).
 * Positives with sign: `+₹1.00`
 */
export function formatCurrency(
  value: number | null | undefined,
  opts?: { compact?: boolean; signed?: boolean }
): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";

  const signed = opts?.signed !== false;
  const abs = Math.abs(value);
  let sign = "";
  if (signed) {
    if (value > 0) sign = "+";
    else if (value < 0) sign = "-";
  } else if (value < 0) {
    // Even without "signed" style, show minus for negative amounts
    sign = "-";
  }

  if (opts?.compact && abs >= 1000) {
    const k = abs >= 100000 ? (abs / 100000).toFixed(1) + "L" : (abs / 1000).toFixed(abs >= 10000 ? 1 : 2) + "k";
    return `${sign}${CURRENCY_SYMBOL}${k}`;
  }

  const body = abs.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${sign}${CURRENCY_SYMBOL}${body}`;
}

export function formatPct(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return `${value.toFixed(digits)}%`;
}

export function formatR(value: number | null | undefined, digits = 2): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  if (value > 0) return `+${value.toFixed(digits)}R`;
  if (value < 0) return `-${Math.abs(value).toFixed(digits)}R`;
  return `${value.toFixed(digits)}R`;
}

export function formatNumber(
  value: number | null | undefined,
  digits = 2
): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return value.toLocaleString("en-IN", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function formatDate(iso?: string, pattern = "MMM d, yyyy"): string {
  if (!iso) return "—";
  const d = parseISO(iso);
  if (!isValid(d)) return "—";
  return format(d, pattern);
}

export function formatDateTime(iso?: string): string {
  if (!iso) return "—";
  const d = parseISO(iso);
  if (!isValid(d)) return "—";
  return format(d, "MMM d, yyyy · h:mm a");
}

export function formatHoldTime(hours: number | null | undefined): string {
  if (hours === null || hours === undefined || Number.isNaN(hours)) return "—";
  if (hours < 1) return `${Math.round(hours * 60)}m`;
  if (hours < 24) return `${hours.toFixed(1)}h`;
  const days = hours / 24;
  if (days < 7) return `${days.toFixed(1)}d`;
  return `${(days / 7).toFixed(1)}w`;
}

export function formatRelative(iso: string): string {
  try {
    return formatDistanceStrict(parseISO(iso), new Date(), { addSuffix: true });
  } catch {
    return "—";
  }
}

export function pnlTone(value: number | null | undefined): "profit" | "loss" | "neutral" {
  if (value === null || value === undefined || value === 0) return "neutral";
  return value > 0 ? "profit" : "loss";
}

export function clsx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}
