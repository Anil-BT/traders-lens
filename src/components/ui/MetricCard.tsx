import { clsx, pnlTone } from "@/lib/format";
import type { ReactNode } from "react";

interface MetricCardProps {
  label: string;
  value: string;
  hint?: string;
  tone?: "profit" | "loss" | "neutral" | "auto";
  rawValue?: number | null;
  icon?: ReactNode;
  className?: string;
  large?: boolean;
}

export function MetricCard({
  label,
  value,
  hint,
  tone = "neutral",
  rawValue,
  icon,
  className,
  large,
}: MetricCardProps) {
  const resolved =
    tone === "auto" ? pnlTone(rawValue ?? null) : tone;

  return (
    <div className={clsx("card p-5 sm:p-6", className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="metric-label">{label}</p>
        {icon && (
          <span className="text-[var(--text-tertiary)] opacity-80">{icon}</span>
        )}
      </div>
      <p
        className={clsx(
          large ? "text-3xl sm:text-4xl font-semibold tracking-tight mt-2" : "metric-value mt-2",
          resolved === "profit" && "pnl-profit",
          resolved === "loss" && "pnl-loss",
          resolved === "neutral" && "text-[var(--text)]"
        )}
        style={{ fontVariantNumeric: "tabular-nums" }}
      >
        {value}
      </p>
      {hint && (
        <p className="mt-1.5 text-xs text-[var(--text-tertiary)]">{hint}</p>
      )}
    </div>
  );
}
