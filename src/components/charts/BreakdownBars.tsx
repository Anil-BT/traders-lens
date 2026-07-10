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
import type { BreakdownItem } from "@/lib/types";
import { formatCurrency, formatPct } from "@/lib/format";

export function BreakdownBars({
  data,
  metric = "totalPnl",
  height = 260,
}: {
  data: BreakdownItem[];
  metric?: "totalPnl" | "winRate" | "avgPnl" | "avgR";
  height?: number;
}) {
  if (!data.length) {
    return (
      <div
        className="flex items-center justify-center text-sm text-[var(--text-tertiary)]"
        style={{ height }}
      >
        No data for this breakdown
      </div>
    );
  }

  const chartData = data.slice(0, 12).map((d) => ({
    name: d.label,
    value:
      metric === "avgR"
        ? d.avgR ?? 0
        : metric === "winRate"
          ? d.winRate
          : metric === "avgPnl"
            ? d.avgPnl
            : d.totalPnl,
    trades: d.trades,
    winRate: d.winRate,
    totalPnl: d.totalPnl,
  }));

  const formatVal = (v: number) => {
    if (metric === "winRate") return formatPct(v);
    if (metric === "avgR") return `${v.toFixed(2)}R`;
    return formatCurrency(v);
  };

  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
          barCategoryGap="18%"
        >
          <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fill: "var(--chart-axis)", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            interval={0}
            angle={chartData.length > 6 ? -25 : 0}
            textAnchor={chartData.length > 6 ? "end" : "middle"}
            height={chartData.length > 6 ? 55 : 30}
          />
          <YAxis
            tick={{ fill: "var(--chart-axis)", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={52}
            tickFormatter={(v) =>
              metric === "winRate"
                ? `${v}`
                : Math.abs(v) >= 1000
                  ? `${(v / 1000).toFixed(1)}k`
                  : String(Math.round(v * 10) / 10)
            }
          />
          <Tooltip
            contentStyle={{
              background: "var(--bg-card)",
              border: "1px solid var(--border)",
              borderRadius: 12,
              fontSize: 13,
            }}
            formatter={(value) => [formatVal(Number(value)), metricLabel(metric)]}
            labelFormatter={(label, payload) => {
              const p = payload?.[0]?.payload;
              return p
                ? `${label} · ${p.trades} trades · WR ${formatPct(p.winRate)}`
                : String(label);
            }}
          />
          <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={48}>
            {chartData.map((entry, i) => (
              <Cell
                key={i}
                fill={
                  entry.value > 0
                    ? "var(--profit)"
                    : entry.value < 0
                      ? "var(--loss)"
                      : "var(--text-tertiary)"
                }
                fillOpacity={0.85}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function metricLabel(m: string) {
  switch (m) {
    case "winRate":
      return "Win rate";
    case "avgPnl":
      return "Avg P&L";
    case "avgR":
      return "Avg R";
    default:
      return "Total P&L";
  }
}
