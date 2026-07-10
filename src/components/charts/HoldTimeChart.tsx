"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { holdTimeBuckets } from "@/lib/metrics";
import type { ComputedTrade } from "@/lib/types";
import { formatCurrency } from "@/lib/format";

export function HoldTimeChart({ trades }: { trades: ComputedTrade[] }) {
  const data = holdTimeBuckets(
    trades.filter((t) => t.status === "closed" && t.pnl !== null)
  ).filter((d) => d.count > 0);

  if (!data.length) {
    return (
      <div className="h-[240px] flex items-center justify-center text-sm text-[var(--text-tertiary)]">
        No hold-time data yet
      </div>
    );
  }

  return (
    <div className="h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: "var(--chart-axis)", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: "var(--chart-axis)", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={48}
            tickFormatter={(v) =>
              Math.abs(v) >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(v)
            }
          />
          <Tooltip
            contentStyle={{
              background: "var(--bg-card)",
              border: "1px solid var(--border)",
              borderRadius: 12,
              fontSize: 13,
            }}
            formatter={(value, name, item) => {
              if (name === "avgPnl")
                return [formatCurrency(Number(value)), "Avg P&L"];
              return [value, name];
            }}
            labelFormatter={(label, payload) => {
              const c = payload?.[0]?.payload?.count;
              return `${label}${c != null ? ` · ${c} trades` : ""}`;
            }}
          />
          <Bar dataKey="avgPnl" radius={[6, 6, 0, 0]} maxBarSize={44}>
            {data.map((d, i) => (
              <Cell
                key={i}
                fill={d.avgPnl >= 0 ? "var(--profit)" : "var(--loss)"}
                fillOpacity={0.85}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
