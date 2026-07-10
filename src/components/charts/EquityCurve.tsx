"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  ReferenceLine,
} from "recharts";
import { format, parseISO } from "date-fns";
import type { EquityPoint } from "@/lib/types";
import { formatCurrency } from "@/lib/format";

export function EquityCurve({ data }: { data: EquityPoint[] }) {
  if (!data.length) {
    return (
      <div className="h-[280px] flex items-center justify-center text-sm text-[var(--text-tertiary)]">
        Equity curve appears after closed trades
      </div>
    );
  }

  const chartData = data.map((d) => ({
    ...d,
    label: format(parseISO(d.date), "MMM d"),
  }));

  const last = chartData[chartData.length - 1]?.equity ?? 0;
  const isPositive = last >= 0;

  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="eqFill" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor={isPositive ? "var(--profit)" : "var(--loss)"}
                stopOpacity={0.28}
              />
              <stop
                offset="100%"
                stopColor={isPositive ? "var(--profit)" : "var(--loss)"}
                stopOpacity={0}
              />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: "var(--chart-axis)", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            minTickGap={40}
          />
          <YAxis
            tick={{ fill: "var(--chart-axis)", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={56}
            tickFormatter={(v) =>
              Math.abs(v) >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(v)
            }
          />
          <ReferenceLine y={0} stroke="var(--border-strong)" strokeDasharray="3 3" />
          <Tooltip
            contentStyle={{
              background: "var(--bg-card)",
              border: "1px solid var(--border)",
              borderRadius: 12,
              boxShadow: "var(--shadow-lg)",
              fontSize: 13,
            }}
            labelStyle={{ color: "var(--text-secondary)", marginBottom: 4 }}
            formatter={(value, name) => {
              if (name === "equity")
                return [formatCurrency(Number(value)), "Equity"];
              if (name === "pnl")
                return [formatCurrency(Number(value)), "Trade P&L"];
              return [value, name];
            }}
            labelFormatter={(_, payload) => {
              const p = payload?.[0]?.payload;
              return p ? `${p.symbol} · ${p.label}` : "";
            }}
          />
          <Area
            type="monotone"
            dataKey="equity"
            stroke={isPositive ? "var(--profit)" : "var(--loss)"}
            strokeWidth={2}
            fill="url(#eqFill)"
            animationDuration={800}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
