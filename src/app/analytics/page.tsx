"use client";

import { useMemo, useState } from "react";
import { useTrades } from "@/context/TradesContext";
import { MetricCard } from "@/components/ui/MetricCard";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { EquityCurve } from "@/components/charts/EquityCurve";
import { BreakdownBars } from "@/components/charts/BreakdownBars";
import { RDistribution } from "@/components/charts/RDistribution";
import { HoldTimeChart } from "@/components/charts/HoldTimeChart";
import {
  buildEquityCurve,
  breakdownByDirection,
  breakdownByEmotion,
  breakdownByHour,
  breakdownBySetup,
  breakdownBySymbol,
  breakdownByTradeType,
  breakdownByWeekday,
  filterTrades,
  computeMetrics,
} from "@/lib/metrics";
import {
  formatCurrency,
  formatNumber,
  formatPct,
  formatR,
  formatHoldTime,
  clsx,
} from "@/lib/format";
import type { TradeType } from "@/lib/types";
import { TRADE_TYPE_LABELS } from "@/lib/types";

type Scope = "all" | TradeType;

export default function AnalyticsPage() {
  const { rangeTrades, loading } = useTrades();
  const [scope, setScope] = useState<Scope>("all");
  const [barMetric, setBarMetric] = useState<"totalPnl" | "winRate" | "avgR">(
    "totalPnl"
  );

  const scoped = useMemo(
    () =>
      filterTrades(rangeTrades, {
        tradeType: scope === "all" ? "all" : scope,
        status: "closed",
      }),
    [rangeTrades, scope]
  );

  const metrics = useMemo(() => computeMetrics(scoped), [scoped]);
  const equity = useMemo(() => buildEquityCurve(scoped), [scoped]);
  const bySetup = useMemo(() => breakdownBySetup(scoped), [scoped]);
  const bySymbol = useMemo(() => breakdownBySymbol(scoped), [scoped]);
  const byType = useMemo(() => breakdownByTradeType(scoped), [scoped]);
  const byDir = useMemo(() => breakdownByDirection(scoped), [scoped]);
  const byDay = useMemo(() => breakdownByWeekday(scoped), [scoped]);
  const byHour = useMemo(() => breakdownByHour(scoped), [scoped]);
  const byEmotion = useMemo(() => breakdownByEmotion(scoped), [scoped]);

  if (loading) {
    return (
      <div className="text-sm text-[var(--text-secondary)] py-20 text-center">
        Loading analytics…
      </div>
    );
  }

  return (
    <div className="space-y-10 fade-in">
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="page-title">Analytics</h1>
          <p className="page-subtitle">
            Dissect your edge by setup, time, emotion, and risk.
          </p>
        </div>
        <div className="segmented">
          <button
            type="button"
            className={scope === "all" ? "active" : ""}
            onClick={() => setScope("all")}
          >
            All styles
          </button>
          {(Object.keys(TRADE_TYPE_LABELS) as TradeType[]).map((t) => (
            <button
              key={t}
              type="button"
              className={scope === t ? "active" : ""}
              onClick={() => setScope(t)}
            >
              {TRADE_TYPE_LABELS[t]}
            </button>
          ))}
        </div>
      </header>

      {/* KPI strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 stagger">
        <MetricCard
          label="Net P&L"
          value={formatCurrency(metrics.totalPnl)}
          tone="auto"
          rawValue={metrics.totalPnl}
          large
        />
        <MetricCard
          label="Win rate"
          value={formatPct(metrics.winRate)}
          hint={`${metrics.winners}W · ${metrics.losers}L · ${metrics.closedTrades} trades`}
        />
        <MetricCard
          label="Profit factor"
          value={
            metrics.profitFactor != null
              ? formatNumber(metrics.profitFactor, 2)
              : "—"
          }
          hint="> 1.5 is strong"
        />
        <MetricCard
          label="Expectancy"
          value={formatCurrency(metrics.expectancy)}
          tone="auto"
          rawValue={metrics.expectancy}
          hint={
            metrics.expectancyR != null
              ? `${formatR(metrics.expectancyR)} per unit risk`
              : undefined
          }
        />
      </section>

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <MetricCard label="Avg R" value={formatR(metrics.avgR)} tone="auto" rawValue={metrics.avgR} />
        <MetricCard
          label="Max drawdown"
          value={formatCurrency(-metrics.maxDrawdown, { signed: false })}
          tone="loss"
          hint={formatPct(metrics.maxDrawdownPct) + " peak-to-trough"}
        />
        <MetricCard
          label="Payoff"
          value={
            metrics.payoffRatio != null
              ? formatNumber(metrics.payoffRatio, 2) + "×"
              : "—"
          }
          hint="Avg win / avg loss"
        />
        <MetricCard
          label="Avg hold"
          value={formatHoldTime(metrics.avgHoldHours)}
          hint="Closed trades only"
        />
      </section>

      {/* Equity */}
      <section className="card p-5 sm:p-6">
        <SectionHeader
          title="Trading curve"
          description={
            scope === "all"
              ? "All closed trades"
              : `${TRADE_TYPE_LABELS[scope]} only`
          }
        />
        <EquityCurve data={equity} />
      </section>

      {/* Metric toggle for bars */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h2 className="text-lg font-semibold tracking-tight">Breakdowns</h2>
        <div className="segmented">
          {(
            [
              ["totalPnl", "P&L"],
              ["winRate", "Win rate"],
              ["avgR", "Avg R"],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              className={barMetric === k ? "active" : ""}
              onClick={() => setBarMetric(k)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card p-5 sm:p-6">
          <SectionHeader title="By setup" description="Where your edge lives" />
          <BreakdownBars data={bySetup} metric={barMetric} />
        </div>
        <div className="card p-5 sm:p-6">
          <SectionHeader title="By symbol" description="Instrument performance" />
          <BreakdownBars data={bySymbol} metric={barMetric} />
        </div>
        <div className="card p-5 sm:p-6">
          <SectionHeader title="By weekday" description="Calendar edge" />
          <BreakdownBars data={byDay} metric={barMetric} />
        </div>
        <div className="card p-5 sm:p-6">
          <SectionHeader
            title="By entry hour"
            description="P&L by hour of entry"
          />
          <BreakdownBars data={byHour} metric={barMetric} />
        </div>
        <div className="card p-5 sm:p-6">
          <SectionHeader title="By direction" description="Long vs short" />
          <BreakdownBars data={byDir} metric={barMetric} />
        </div>
        <div className="card p-5 sm:p-6">
          <SectionHeader
            title="By emotion"
            description="Psychology vs outcomes"
          />
          <BreakdownBars data={byEmotion} metric={barMetric} />
        </div>
      </section>

      {scope === "all" && byType.length > 0 && (
        <section className="card p-5 sm:p-6">
          <SectionHeader
            title="Trade style comparison"
            description="Intraday · Swing · Positional side by side"
          />
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Style</th>
                  <th>Trades</th>
                  <th>Win rate</th>
                  <th>Total P&L</th>
                  <th>Avg P&L</th>
                  <th>Avg R</th>
                  <th>Profit factor</th>
                </tr>
              </thead>
              <tbody>
                {byType.map((b) => (
                  <tr key={b.key}>
                    <td>
                      <span className={`badge badge-${b.key}`}>{b.label}</span>
                    </td>
                    <td>{b.trades}</td>
                    <td>{formatPct(b.winRate)}</td>
                    <td
                      className={clsx(
                        "font-semibold tabular-nums",
                        b.totalPnl > 0 && "pnl-profit",
                        b.totalPnl < 0 && "pnl-loss"
                      )}
                    >
                      {formatCurrency(b.totalPnl)}
                    </td>
                    <td
                      className={clsx(
                        "tabular-nums",
                        b.avgPnl > 0 && "pnl-profit",
                        b.avgPnl < 0 && "pnl-loss"
                      )}
                    >
                      {formatCurrency(b.avgPnl)}
                    </td>
                    <td className="tabular-nums">{formatR(b.avgR)}</td>
                    <td>
                      {b.profitFactor != null
                        ? formatNumber(b.profitFactor, 2)
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card p-5 sm:p-6">
          <SectionHeader
            title="R-multiple distribution"
            description="Histogram of risk-adjusted outcomes"
          />
          <RDistribution trades={scoped} />
        </div>
        <div className="card p-5 sm:p-6">
          <SectionHeader
            title="Hold time vs avg P&L"
            description="Are you cutting winners or holding losers?"
          />
          <HoldTimeChart trades={scoped} />
        </div>
      </section>

      {/* Insights callouts */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <InsightCard
          title="Best setup"
          body={
            bySetup[0]
              ? `${bySetup[0].label} · ${formatCurrency(bySetup[0].totalPnl)} · ${formatPct(bySetup[0].winRate)} WR`
              : "Log setups to unlock this"
          }
        />
        <InsightCard
          title="Best day"
          body={
            [...byDay].sort((a, b) => b.totalPnl - a.totalPnl)[0]
              ? `${[...byDay].sort((a, b) => b.totalPnl - a.totalPnl)[0].label} · ${formatCurrency([...byDay].sort((a, b) => b.totalPnl - a.totalPnl)[0].totalPnl)}`
              : "Need more data"
          }
        />
        <InsightCard
          title="Emotion leak"
          body={
            [...byEmotion]
              .filter((e) => e.key !== "Unlogged" && e.trades >= 2)
              .sort((a, b) => a.totalPnl - b.totalPnl)[0]
              ? `${[...byEmotion].filter((e) => e.key !== "Unlogged" && e.trades >= 2).sort((a, b) => a.totalPnl - b.totalPnl)[0].label} costs ${formatCurrency(Math.abs([...byEmotion].filter((e) => e.key !== "Unlogged" && e.trades >= 2).sort((a, b) => a.totalPnl - b.totalPnl)[0].totalPnl), { signed: false })}`
              : "Tag emotions on trades"
          }
        />
      </section>
    </div>
  );
}

function InsightCard({ title, body }: { title: string; body: string }) {
  return (
    <div className="card-flat p-5">
      <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
        Insight
      </p>
      <h3 className="text-base font-semibold tracking-tight mt-1">{title}</h3>
      <p className="text-sm text-[var(--text-secondary)] mt-1.5 leading-relaxed">
        {body}
      </p>
    </div>
  );
}
