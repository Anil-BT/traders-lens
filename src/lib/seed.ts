import { v4 as uuid } from "uuid";
import { subDays, addHours, setHours, setMinutes, formatISO } from "date-fns";
import type { Trade, TradeType, EmotionTag } from "./types";
import { bulkAddTrades, getAllTrades } from "./db";

function dt(daysAgo: number, hour: number, minute = 0): string {
  const d = setMinutes(setHours(subDays(new Date(), daysAgo), hour), minute);
  return formatISO(d);
}

function holdExit(entryIso: string, hours: number): string {
  return formatISO(addHours(new Date(entryIso), hours));
}

type SeedSpec = {
  symbol: string;
  direction: "long" | "short";
  tradeType: TradeType;
  daysAgo: number;
  hour: number;
  entry: number;
  exit: number;
  qty: number;
  stop: number;
  target: number;
  setup: string;
  emotion: EmotionTag;
  holdH: number;
  fees?: number;
  notes?: string;
  thesis?: string;
};

const SPECS: SeedSpec[] = [
  // Intraday
  { symbol: "AAPL", direction: "long", tradeType: "intraday", daysAgo: 1, hour: 9, entry: 198.4, exit: 200.1, qty: 100, stop: 197.2, target: 201.5, setup: "Opening Range", emotion: "disciplined", holdH: 1.5 },
  { symbol: "NVDA", direction: "long", tradeType: "intraday", daysAgo: 1, hour: 10, entry: 132.5, exit: 131.2, qty: 50, stop: 131.0, target: 135.0, setup: "Breakout", emotion: "fomo", holdH: 0.8, notes: "Chased extended move" },
  { symbol: "TSLA", direction: "short", tradeType: "intraday", daysAgo: 2, hour: 11, entry: 248.0, exit: 244.5, qty: 40, stop: 251.0, target: 242.0, setup: "VWAP Bounce", emotion: "calm", holdH: 2.2 },
  { symbol: "SPY", direction: "long", tradeType: "intraday", daysAgo: 2, hour: 9, entry: 548.2, exit: 549.8, qty: 80, stop: 547.0, target: 551.0, setup: "Gap & Go", emotion: "confident", holdH: 0.6 },
  { symbol: "META", direction: "long", tradeType: "intraday", daysAgo: 3, hour: 14, entry: 512.0, exit: 508.5, qty: 30, stop: 509.0, target: 520.0, setup: "Pullback", emotion: "fearful", holdH: 1.1 },
  { symbol: "AMD", direction: "long", tradeType: "intraday", daysAgo: 3, hour: 10, entry: 162.3, exit: 165.1, qty: 60, stop: 160.8, target: 166.0, setup: "Breakout", emotion: "disciplined", holdH: 2.5 },
  { symbol: "QQQ", direction: "short", tradeType: "intraday", daysAgo: 4, hour: 13, entry: 478.5, exit: 479.8, qty: 50, stop: 480.5, target: 475.0, setup: "Mean Reversion", emotion: "bored", holdH: 0.9 },
  { symbol: "AAPL", direction: "long", tradeType: "intraday", daysAgo: 5, hour: 9, entry: 196.0, exit: 198.4, qty: 100, stop: 194.8, target: 199.5, setup: "Opening Range", emotion: "calm", holdH: 3.0 },
  { symbol: "MSFT", direction: "long", tradeType: "intraday", daysAgo: 6, hour: 10, entry: 428.0, exit: 426.2, qty: 25, stop: 425.5, target: 432.0, setup: "Pullback", emotion: "revenge", holdH: 1.4, notes: "Re-entered after earlier loss" },
  { symbol: "NVDA", direction: "long", tradeType: "intraday", daysAgo: 7, hour: 9, entry: 128.0, exit: 131.5, qty: 80, stop: 126.5, target: 132.0, setup: "Gap & Go", emotion: "confident", holdH: 2.0 },
  { symbol: "AMZN", direction: "short", tradeType: "intraday", daysAgo: 8, hour: 15, entry: 186.5, exit: 185.2, qty: 40, stop: 188.0, target: 184.0, setup: "Support/Resistance", emotion: "disciplined", holdH: 0.5 },
  { symbol: "TSLA", direction: "long", tradeType: "intraday", daysAgo: 9, hour: 10, entry: 242.0, exit: 239.0, qty: 50, stop: 239.5, target: 248.0, setup: "Breakout", emotion: "euphoric", holdH: 1.8 },
  { symbol: "SPY", direction: "long", tradeType: "intraday", daysAgo: 10, hour: 9, entry: 545.0, exit: 547.5, qty: 100, stop: 543.5, target: 548.5, setup: "Opening Range", emotion: "calm", holdH: 1.2 },
  { symbol: "GOOGL", direction: "long", tradeType: "intraday", daysAgo: 11, hour: 11, entry: 172.4, exit: 174.0, qty: 70, stop: 171.0, target: 175.0, setup: "VWAP Bounce", emotion: "disciplined", holdH: 2.8 },
  { symbol: "NFLX", direction: "short", tradeType: "intraday", daysAgo: 12, hour: 14, entry: 680.0, exit: 675.5, qty: 15, stop: 685.0, target: 670.0, setup: "Reversal", emotion: "confident", holdH: 1.0 },
  // Swing
  { symbol: "NVDA", direction: "long", tradeType: "swing", daysAgo: 18, hour: 10, entry: 118.0, exit: 128.5, qty: 40, stop: 112.0, target: 130.0, setup: "Trend Continuation", emotion: "disciplined", holdH: 72 },
  { symbol: "AAPL", direction: "long", tradeType: "swing", daysAgo: 25, hour: 15, entry: 188.0, exit: 196.5, qty: 50, stop: 182.0, target: 200.0, setup: "Pullback", emotion: "calm", holdH: 96 },
  { symbol: "META", direction: "long", tradeType: "swing", daysAgo: 20, hour: 11, entry: 495.0, exit: 485.0, qty: 20, stop: 480.0, target: 520.0, setup: "Breakout", emotion: "fomo", holdH: 48, notes: "Bought extended weekly high" },
  { symbol: "AMD", direction: "long", tradeType: "swing", daysAgo: 30, hour: 10, entry: 148.0, exit: 162.0, qty: 60, stop: 140.0, target: 165.0, setup: "Trend Continuation", emotion: "confident", holdH: 120 },
  { symbol: "TSLA", direction: "short", tradeType: "swing", daysAgo: 22, hour: 14, entry: 265.0, exit: 248.0, qty: 30, stop: 275.0, target: 245.0, setup: "Reversal", emotion: "disciplined", holdH: 80 },
  { symbol: "MSFT", direction: "long", tradeType: "swing", daysAgo: 35, hour: 10, entry: 410.0, exit: 425.0, qty: 25, stop: 400.0, target: 430.0, setup: "Support/Resistance", emotion: "calm", holdH: 144 },
  { symbol: "AMZN", direction: "long", tradeType: "swing", daysAgo: 28, hour: 11, entry: 178.0, exit: 175.0, qty: 40, stop: 172.0, target: 190.0, setup: "Earnings Play", emotion: "fearful", holdH: 36 },
  { symbol: "QQQ", direction: "long", tradeType: "swing", daysAgo: 15, hour: 15, entry: 465.0, exit: 478.0, qty: 40, stop: 455.0, target: 480.0, setup: "Trend Continuation", emotion: "disciplined", holdH: 60 },
  { symbol: "GOOGL", direction: "long", tradeType: "swing", daysAgo: 40, hour: 10, entry: 165.0, exit: 172.0, qty: 50, stop: 158.0, target: 175.0, setup: "Pullback", emotion: "calm", holdH: 168 },
  { symbol: "SPY", direction: "short", tradeType: "swing", daysAgo: 45, hour: 14, entry: 552.0, exit: 545.0, qty: 30, stop: 558.0, target: 540.0, setup: "Mean Reversion", emotion: "confident", holdH: 52 },
  // Positional
  { symbol: "NVDA", direction: "long", tradeType: "positional", daysAgo: 90, hour: 10, entry: 95.0, exit: 118.0, qty: 50, stop: 85.0, target: 125.0, setup: "Trend Continuation", emotion: "disciplined", holdH: 720, thesis: "AI capex cycle still intact" },
  { symbol: "AAPL", direction: "long", tradeType: "positional", daysAgo: 75, hour: 11, entry: 175.0, exit: 188.0, qty: 40, stop: 165.0, target: 195.0, setup: "Support/Resistance", emotion: "calm", holdH: 480 },
  { symbol: "MSFT", direction: "long", tradeType: "positional", daysAgo: 100, hour: 10, entry: 390.0, exit: 410.0, qty: 20, stop: 370.0, target: 420.0, setup: "Trend Continuation", emotion: "confident", holdH: 600 },
  { symbol: "META", direction: "long", tradeType: "positional", daysAgo: 60, hour: 15, entry: 460.0, exit: 495.0, qty: 25, stop: 430.0, target: 510.0, setup: "Earnings Play", emotion: "disciplined", holdH: 360 },
  { symbol: "AMD", direction: "long", tradeType: "positional", daysAgo: 85, hour: 10, entry: 135.0, exit: 128.0, qty: 50, stop: 125.0, target: 160.0, setup: "Breakout", emotion: "fomo", holdH: 400, notes: "Thesis invalidated — cut" },
  { symbol: "AMZN", direction: "long", tradeType: "positional", daysAgo: 50, hour: 11, entry: 170.0, exit: 186.0, qty: 35, stop: 158.0, target: 190.0, setup: "Trend Continuation", emotion: "calm", holdH: 300 },
  // More recent mix
  { symbol: "AAPL", direction: "short", tradeType: "intraday", daysAgo: 0, hour: 10, entry: 200.5, exit: 199.2, qty: 80, stop: 202.0, target: 198.0, setup: "VWAP Bounce", emotion: "disciplined", holdH: 1.6 },
  { symbol: "NVDA", direction: "long", tradeType: "intraday", daysAgo: 0, hour: 9, entry: 133.0, exit: 135.2, qty: 60, stop: 131.5, target: 136.0, setup: "Opening Range", emotion: "confident", holdH: 2.1 },
  { symbol: "TSLA", direction: "long", tradeType: "swing", daysAgo: 6, hour: 15, entry: 240.0, exit: 252.0, qty: 35, stop: 228.0, target: 255.0, setup: "Pullback", emotion: "calm", holdH: 56 },
  { symbol: "SPY", direction: "long", tradeType: "intraday", daysAgo: 4, hour: 10, entry: 546.5, exit: 545.0, qty: 90, stop: 545.2, target: 549.0, setup: "Pullback", emotion: "revenge", holdH: 0.7 },
  { symbol: "META", direction: "long", tradeType: "swing", daysAgo: 12, hour: 10, entry: 500.0, exit: 518.0, qty: 20, stop: 488.0, target: 525.0, setup: "Trend Continuation", emotion: "disciplined", holdH: 88 },
  { symbol: "QQQ", direction: "long", tradeType: "intraday", daysAgo: 5, hour: 14, entry: 476.0, exit: 478.2, qty: 45, stop: 474.5, target: 479.5, setup: "Mean Reversion", emotion: "calm", holdH: 1.3 },
  { symbol: "GOOGL", direction: "short", tradeType: "intraday", daysAgo: 7, hour: 11, entry: 173.5, exit: 174.8, qty: 50, stop: 175.2, target: 171.0, setup: "Reversal", emotion: "fearful", holdH: 0.9 },
  { symbol: "NFLX", direction: "long", tradeType: "positional", daysAgo: 55, hour: 10, entry: 620.0, exit: 680.0, qty: 10, stop: 580.0, target: 700.0, setup: "Trend Continuation", emotion: "confident", holdH: 520 },
  { symbol: "AMD", direction: "long", tradeType: "intraday", daysAgo: 8, hour: 9, entry: 158.0, exit: 161.5, qty: 70, stop: 156.0, target: 162.5, setup: "Gap & Go", emotion: "disciplined", holdH: 2.4 },
];

function riskFromStop(s: SeedSpec): number {
  const perShare =
    s.direction === "long" ? s.entry - s.stop : s.stop - s.entry;
  return Math.max(perShare * s.qty, 1);
}

export function buildSeedTrades(): Trade[] {
  const now = new Date().toISOString();
  return SPECS.map((s) => {
    const entryDate = dt(s.daysAgo, s.hour, Math.floor(Math.random() * 30));
    const exitDate = holdExit(entryDate, s.holdH);
    return {
      id: uuid(),
      symbol: s.symbol,
      direction: s.direction,
      tradeType: s.tradeType,
      status: "closed" as const,
      entryDate,
      exitDate,
      entryPrice: s.entry,
      exitPrice: s.exit,
      quantity: s.qty,
      stopLoss: s.stop,
      takeProfit: s.target,
      fees: s.fees ?? 2.5,
      setup: s.setup,
      tags: [s.tradeType, s.setup.toLowerCase().replace(/\s+/g, "-")],
      emotion: s.emotion,
      notes: s.notes,
      thesis: s.thesis,
      riskAmount: riskFromStop(s),
      createdAt: now,
      updatedAt: now,
    };
  });
}

export async function seedIfEmpty(): Promise<boolean> {
  const existing = await getAllTrades();
  if (existing.length > 0) return false;
  await bulkAddTrades(buildSeedTrades());
  return true;
}

export async function reseedDemoData(): Promise<void> {
  const { clearAllTrades } = await import("./db");
  await clearAllTrades();
  await bulkAddTrades(buildSeedTrades());
}
