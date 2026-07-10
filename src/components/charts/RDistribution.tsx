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
  ReferenceLine,
} from "recharts";
import { rDistribution } from "@/lib/metrics";
import type { ComputedTrade } from "@/lib/types";

export function RDistribution({ trades }: { trades: ComputedTrade[] }) {
  const data = rDistribution(
    trades.filter((t) => t.status === "closed"),
    0.5
  );

  if (!data.length) {
    return (
      <div className="h-[240px] flex items-center justify-center text-sm text-[var(--text-tertiary)]">
        Add stop loss or risk amount to see R distribution
      </div>
    );
  }

  return (
    <div className="h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
          <XAxis
            dataKey="mid"
            tick={{ fill: "var(--chart-axis)", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => `${v}R`}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fill: "var(--chart-axis)", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={28}
          />
          <ReferenceLine x={0} stroke="var(--border-strong)" />
          <Tooltip
            contentStyle={{
              background: "var(--bg-card)",
              border: "1px solid var(--border)",
              borderRadius: 12,
              fontSize: 13,
            }}
            formatter={(value) => [value, "Trades"]}
            labelFormatter={(_, payload) =>
              payload?.[0]?.payload?.bucket
                ? `${payload[0].payload.bucket} R`
                : ""
            }
          />
          <Bar dataKey="count" radius={[5, 5, 0, 0]} maxBarSize={36}>
            {data.map((d, i) => (
              <Cell
                key={i}
                fill={d.mid >= 0 ? "var(--profit)" : "var(--loss)"}
                fillOpacity={0.8}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
