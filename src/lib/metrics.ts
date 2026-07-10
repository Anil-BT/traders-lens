import {
  differenceInMinutes,
  format,
  getDay,
  getHours,
  parseISO,
  startOfDay,
} from "date-fns";
import type {
  BreakdownItem,
  ComputedTrade,
  DayPnl,
  EquityPoint,
  PerformanceMetrics,
  Trade,
  TradeFilters,
  TradeType,
} from "./types";
import { TRADE_TYPE_LABELS } from "./types";

/**
 * Options-style P&L on premium / price:
 * Long  → profit when exit > entry  (buy low, sell high)
 * Short → profit when exit > entry  (options short treated as premium leg;
 *           entry 10 → exit 11 = profit, same price direction as long)
 *
 * P&L = (exit − entry) × quantity − fees  for both sides.
 * Direction is kept for analytics / bias tagging.
 */
export function computePnl(trade: Trade): number | null {
  if (trade.status !== "closed" || trade.exitPrice == null) return null;
  const diff = trade.exitPrice - trade.entryPrice;
  return diff * trade.quantity - (trade.fees || 0);
}

/** Trades closed on a calendar day (local), by exit date. */
export function tradesForDate(
  trades: ComputedTrade[],
  dateKey: string
): ComputedTrade[] {
  return trades.filter((t) => {
    if (t.status !== "closed" || !t.exitDate || t.pnl === null) return false;
    return format(startOfDay(parseISO(t.exitDate)), "yyyy-MM-dd") === dateKey;
  });
}

export function daySummary(trades: ComputedTrade[], dateKey: string) {
  const list = tradesForDate(trades, dateKey);
  const pnl = list.reduce((s, t) => s + (t.pnl ?? 0), 0);
  const winners = list.filter((t) => (t.pnl ?? 0) > 0).length;
  return {
    trades: list,
    count: list.length,
    pnl,
    winners,
    losers: list.filter((t) => (t.pnl ?? 0) < 0).length,
    winRate: list.length ? (winners / list.length) * 100 : 0,
  };
}

export function computeRMultiple(trade: Trade, pnl: number | null): number | null {
  if (pnl === null) return null;
  if (trade.riskAmount && trade.riskAmount > 0) {
    return pnl / trade.riskAmount;
  }
  // Infer 1R from stop distance (absolute premium risk)
  if (trade.stopLoss != null && trade.stopLoss > 0) {
    const riskPerUnit = Math.abs(trade.entryPrice - trade.stopLoss);
    if (riskPerUnit > 0) {
      const risk = riskPerUnit * trade.quantity;
      return risk > 0 ? pnl / risk : null;
    }
  }
  return null;
}

export function computeHoldHours(trade: Trade): number | null {
  if (!trade.exitDate) return null;
  const mins = differenceInMinutes(parseISO(trade.exitDate), parseISO(trade.entryDate));
  return mins / 60;
}

export function computePlannedRR(trade: Trade): number | null {
  if (trade.stopLoss == null || trade.takeProfit == null) return null;
  // Options premium style: risk/reward from absolute price moves
  const risk = Math.abs(trade.entryPrice - trade.stopLoss);
  const reward = Math.abs(trade.takeProfit - trade.entryPrice);
  if (risk <= 0) return null;
  return reward / risk;
}

export function enrichTrade(trade: Trade): ComputedTrade {
  const pnl = computePnl(trade);
  return {
    ...trade,
    pnl,
    rMultiple: computeRMultiple(trade, pnl),
    holdHours: computeHoldHours(trade),
    riskRewardPlanned: computePlannedRR(trade),
  };
}

export function enrichTrades(trades: Trade[]): ComputedTrade[] {
  return trades.map(enrichTrade);
}

export function filterTrades(
  trades: ComputedTrade[],
  filters: TradeFilters = {}
): ComputedTrade[] {
  return trades.filter((t) => {
    if (filters.tradeType && filters.tradeType !== "all" && t.tradeType !== filters.tradeType)
      return false;
    if (filters.direction && filters.direction !== "all" && t.direction !== filters.direction)
      return false;
    if (filters.status && filters.status !== "all" && t.status !== filters.status)
      return false;
    if (filters.setup && filters.setup !== "all" && t.setup !== filters.setup) return false;
    if (filters.symbol && !t.symbol.toLowerCase().includes(filters.symbol.toLowerCase()))
      return false;
    if (filters.search) {
      const q = filters.search.toLowerCase();
      const hay = `${t.symbol} ${t.setup ?? ""} ${t.notes ?? ""} ${t.thesis ?? ""} ${t.tags.join(" ")}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (filters.range?.from || filters.range?.to) {
      // Use exit day for closed trades, entry day for open
      const day = (t.exitDate || t.entryDate).slice(0, 10);
      if (filters.range.from && day < filters.range.from) return false;
      if (filters.range.to && day > filters.range.to) return false;
    }
    return true;
  });
}

export function buildEquityCurve(trades: ComputedTrade[]): EquityPoint[] {
  const closed = trades
    .filter((t) => t.status === "closed" && t.pnl !== null && t.exitDate)
    .sort((a, b) => (a.exitDate! > b.exitDate! ? 1 : -1));

  let equity = 0;
  let peak = 0;
  return closed.map((t) => {
    equity += t.pnl!;
    peak = Math.max(peak, equity);
    const drawdown = peak - equity;
    return {
      date: t.exitDate!,
      equity,
      pnl: t.pnl!,
      tradeId: t.id,
      symbol: t.symbol,
      drawdown,
    };
  });
}

export function computeMetrics(trades: ComputedTrade[]): PerformanceMetrics {
  const closed = trades.filter((t) => t.status === "closed" && t.pnl !== null);
  const open = trades.filter((t) => t.status === "open");
  const winners = closed.filter((t) => t.pnl! > 0);
  const losers = closed.filter((t) => t.pnl! < 0);
  const breakeven = closed.filter((t) => t.pnl === 0);

  const totalPnl = closed.reduce((s, t) => s + t.pnl!, 0);
  const grossProfit = winners.reduce((s, t) => s + t.pnl!, 0);
  const grossLoss = Math.abs(losers.reduce((s, t) => s + t.pnl!, 0));

  const avgWin = winners.length ? grossProfit / winners.length : null;
  const avgLoss = losers.length ? grossLoss / losers.length : null;
  const winRate = closed.length ? (winners.length / closed.length) * 100 : 0;

  const profitFactor =
    grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? Infinity : null;

  const expectancy =
    closed.length && avgWin !== null && avgLoss !== null
      ? (winRate / 100) * avgWin - ((100 - winRate) / 100) * avgLoss
      : closed.length
        ? totalPnl / closed.length
        : null;

  const withR = closed.filter((t) => t.rMultiple !== null);
  const avgR = withR.length
    ? withR.reduce((s, t) => s + t.rMultiple!, 0) / withR.length
    : null;
  const winR = withR.filter((t) => t.rMultiple! > 0);
  const lossR = withR.filter((t) => t.rMultiple! < 0);
  const avgWinR = winR.length
    ? winR.reduce((s, t) => s + t.rMultiple!, 0) / winR.length
    : null;
  const avgLossR = lossR.length
    ? lossR.reduce((s, t) => s + t.rMultiple!, 0) / lossR.length
    : null;
  const expectancyR =
    withR.length && avgWinR !== null && avgLossR !== null
      ? (winR.length / withR.length) * avgWinR +
        (lossR.length / withR.length) * avgLossR
      : avgR;

  const curve = buildEquityCurve(closed);
  let maxDrawdown = 0;
  let maxDrawdownPct = 0;
  let peak = 0;
  for (const p of curve) {
    peak = Math.max(peak, p.equity);
    maxDrawdown = Math.max(maxDrawdown, p.drawdown);
    if (peak > 0) {
      maxDrawdownPct = Math.max(maxDrawdownPct, (p.drawdown / peak) * 100);
    }
  }

  const pnls = closed.map((t) => t.pnl!);
  const bestTrade = pnls.length ? Math.max(...pnls) : null;
  const worstTrade = pnls.length ? Math.min(...pnls) : null;

  const holds = closed.filter((t) => t.holdHours !== null).map((t) => t.holdHours!);
  const avgHoldHours = holds.length
    ? holds.reduce((a, b) => a + b, 0) / holds.length
    : null;

  // Streaks (chronological by exit)
  const chronological = [...closed].sort((a, b) =>
    a.exitDate! > b.exitDate! ? 1 : -1
  );
  let currentStreak = 0;
  let longestWin = 0;
  let longestLoss = 0;
  let run = 0;
  let runSign = 0;

  for (const t of chronological) {
    const sign = t.pnl! > 0 ? 1 : t.pnl! < 0 ? -1 : 0;
    if (sign === 0) continue;
    if (sign === runSign) {
      run += 1;
    } else {
      runSign = sign;
      run = 1;
    }
    if (sign > 0) longestWin = Math.max(longestWin, run);
    else longestLoss = Math.max(longestLoss, run);
  }
  currentStreak = runSign * run;

  const payoffRatio =
    avgWin !== null && avgLoss !== null && avgLoss > 0 ? avgWin / avgLoss : null;

  return {
    totalTrades: trades.length,
    closedTrades: closed.length,
    openTrades: open.length,
    winners: winners.length,
    losers: losers.length,
    breakeven: breakeven.length,
    winRate,
    totalPnl,
    grossProfit,
    grossLoss,
    profitFactor:
      profitFactor === Infinity ? null : profitFactor === null ? null : profitFactor,
    expectancy,
    avgWin,
    avgLoss,
    avgR,
    avgWinR,
    avgLossR,
    expectancyR,
    maxDrawdown,
    maxDrawdownPct,
    bestTrade,
    worstTrade,
    avgHoldHours,
    currentStreak,
    longestWinStreak: longestWin,
    longestLossStreak: longestLoss,
    payoffRatio,
  };
}

function breakdownFromGroups(
  groups: Map<string, ComputedTrade[]>,
  labelFn?: (key: string) => string
): BreakdownItem[] {
  const items: BreakdownItem[] = [];
  for (const [key, list] of groups) {
    const closed = list.filter((t) => t.pnl !== null);
    const winners = closed.filter((t) => t.pnl! > 0);
    const totalPnl = closed.reduce((s, t) => s + t.pnl!, 0);
    const grossProfit = winners.reduce((s, t) => s + t.pnl!, 0);
    const grossLoss = Math.abs(
      closed.filter((t) => t.pnl! < 0).reduce((s, t) => s + t.pnl!, 0)
    );
    const withR = closed.filter((t) => t.rMultiple !== null);
    items.push({
      key,
      label: labelFn ? labelFn(key) : key,
      trades: closed.length,
      winRate: closed.length ? (winners.length / closed.length) * 100 : 0,
      totalPnl,
      avgPnl: closed.length ? totalPnl / closed.length : 0,
      avgR: withR.length
        ? withR.reduce((s, t) => s + t.rMultiple!, 0) / withR.length
        : null,
      profitFactor:
        grossLoss > 0
          ? grossProfit / grossLoss
          : grossProfit > 0
            ? null
            : null,
    });
  }
  return items.sort((a, b) => b.totalPnl - a.totalPnl);
}

export function breakdownByTradeType(trades: ComputedTrade[]): BreakdownItem[] {
  const map = new Map<string, ComputedTrade[]>();
  for (const t of trades) {
    const k = t.tradeType;
    if (!map.has(k)) map.set(k, []);
    map.get(k)!.push(t);
  }
  return breakdownFromGroups(map, (k) => TRADE_TYPE_LABELS[k as TradeType] ?? k);
}

export function breakdownBySetup(trades: ComputedTrade[]): BreakdownItem[] {
  const map = new Map<string, ComputedTrade[]>();
  for (const t of trades) {
    const k = t.setup?.trim() || "Untagged";
    if (!map.has(k)) map.set(k, []);
    map.get(k)!.push(t);
  }
  return breakdownFromGroups(map);
}

export function breakdownBySymbol(trades: ComputedTrade[]): BreakdownItem[] {
  const map = new Map<string, ComputedTrade[]>();
  for (const t of trades) {
    if (!map.has(t.symbol)) map.set(t.symbol, []);
    map.get(t.symbol)!.push(t);
  }
  return breakdownFromGroups(map);
}

export function breakdownByDirection(trades: ComputedTrade[]): BreakdownItem[] {
  const map = new Map<string, ComputedTrade[]>();
  for (const t of trades) {
    if (!map.has(t.direction)) map.set(t.direction, []);
    map.get(t.direction)!.push(t);
  }
  return breakdownFromGroups(map, (k) => (k === "long" ? "Long" : "Short"));
}

export function breakdownByEmotion(trades: ComputedTrade[]): BreakdownItem[] {
  const map = new Map<string, ComputedTrade[]>();
  for (const t of trades) {
    const k = t.emotion?.trim() || "Unlogged";
    if (!map.has(k)) map.set(k, []);
    map.get(k)!.push(t);
  }
  return breakdownFromGroups(map, (k) => k.charAt(0).toUpperCase() + k.slice(1));
}

export function breakdownByWeekday(trades: ComputedTrade[]): BreakdownItem[] {
  const names = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const map = new Map<string, ComputedTrade[]>();
  for (const t of trades) {
    if (!t.exitDate && !t.entryDate) continue;
    const d = parseISO(t.exitDate || t.entryDate);
    const k = String(getDay(d));
    if (!map.has(k)) map.set(k, []);
    map.get(k)!.push(t);
  }
  return breakdownFromGroups(map, (k) => names[Number(k)]).sort(
    (a, b) => Number(a.key) - Number(b.key)
  );
}

/** Performance by entry hour (0–23), all trade styles. */
export function breakdownByHour(trades: ComputedTrade[]): BreakdownItem[] {
  const map = new Map<string, ComputedTrade[]>();
  for (const t of trades) {
    const d = parseISO(t.entryDate);
    const h = getHours(d);
    const k = String(h).padStart(2, "0");
    if (!map.has(k)) map.set(k, []);
    map.get(k)!.push(t);
  }
  return breakdownFromGroups(map, (k) => `${k}:00`).sort((a, b) =>
    a.key.localeCompare(b.key)
  );
}

export function rDistribution(
  trades: ComputedTrade[],
  bucketSize = 0.5
): { bucket: string; count: number; mid: number }[] {
  const withR = trades.filter((t) => t.rMultiple !== null);
  if (!withR.length) return [];
  const buckets = new Map<number, number>();
  for (const t of withR) {
    const mid =
      Math.floor(t.rMultiple! / bucketSize) * bucketSize + bucketSize / 2;
    const key = Math.round(mid * 100) / 100;
    buckets.set(key, (buckets.get(key) || 0) + 1);
  }
  return Array.from(buckets.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([mid, count]) => ({
      mid,
      count,
      bucket: `${(mid - bucketSize / 2).toFixed(1)} → ${(mid + bucketSize / 2).toFixed(1)}`,
    }));
}

export function dailyPnlMap(trades: ComputedTrade[]): DayPnl[] {
  const map = new Map<string, { pnl: number; trades: number; wins: number }>();
  for (const t of trades) {
    if (t.pnl === null || !t.exitDate) continue;
    const day = format(startOfDay(parseISO(t.exitDate)), "yyyy-MM-dd");
    const cur = map.get(day) || { pnl: 0, trades: 0, wins: 0 };
    cur.pnl += t.pnl;
    cur.trades += 1;
    if (t.pnl > 0) cur.wins += 1;
    map.set(day, cur);
  }
  return Array.from(map.entries())
    .map(([date, v]) => ({
      date,
      pnl: v.pnl,
      trades: v.trades,
      winRate: v.trades ? (v.wins / v.trades) * 100 : 0,
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function holdTimeBuckets(
  trades: ComputedTrade[]
): { label: string; count: number; avgPnl: number }[] {
  const defs = [
    { label: "< 15m", min: 0, max: 0.25 },
    { label: "15–60m", min: 0.25, max: 1 },
    { label: "1–4h", min: 1, max: 4 },
    { label: "4–24h", min: 4, max: 24 },
    { label: "1–5d", min: 24, max: 120 },
    { label: "5–20d", min: 120, max: 480 },
    { label: "20d+", min: 480, max: Infinity },
  ];
  return defs.map((d) => {
    const list = trades.filter(
      (t) =>
        t.holdHours !== null &&
        t.pnl !== null &&
        t.holdHours! >= d.min &&
        t.holdHours! < d.max
    );
    const avgPnl = list.length
      ? list.reduce((s, t) => s + t.pnl!, 0) / list.length
      : 0;
    return { label: d.label, count: list.length, avgPnl };
  });
}
