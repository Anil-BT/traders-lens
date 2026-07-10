export type TradeDirection = "long" | "short";
export type TradeType = "intraday" | "swing" | "positional";
export type TradeStatus = "open" | "closed";

export type EmotionTag =
  | "calm"
  | "confident"
  | "fearful"
  | "fomo"
  | "revenge"
  | "bored"
  | "euphoric"
  | "disciplined";

export interface Trade {
  id: string;
  symbol: string;
  direction: TradeDirection;
  tradeType: TradeType;
  status: TradeStatus;
  entryDate: string; // ISO datetime
  exitDate?: string;
  entryPrice: number;
  exitPrice?: number;
  /** Option strike price (e.g. 24500) */
  strikePrice?: number;
  quantity: number;
  stopLoss?: number;
  takeProfit?: number;
  fees: number;
  setup?: string;
  tags: string[];
  emotion?: EmotionTag | string;
  notes?: string;
  thesis?: string;
  /** Amount risked at entry (1R). Used for R-multiple. */
  riskAmount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface TradeInput {
  symbol: string;
  direction: TradeDirection;
  tradeType: TradeType;
  status: TradeStatus;
  entryDate: string;
  exitDate?: string;
  entryPrice: number;
  exitPrice?: number;
  strikePrice?: number;
  quantity: number;
  stopLoss?: number;
  takeProfit?: number;
  fees?: number;
  setup?: string;
  tags?: string[];
  emotion?: string;
  notes?: string;
  thesis?: string;
  riskAmount?: number;
}

export interface ComputedTrade extends Trade {
  pnl: number | null;
  rMultiple: number | null;
  holdHours: number | null;
  riskRewardPlanned: number | null;
}

export interface PerformanceMetrics {
  totalTrades: number;
  closedTrades: number;
  openTrades: number;
  winners: number;
  losers: number;
  breakeven: number;
  winRate: number;
  totalPnl: number;
  grossProfit: number;
  grossLoss: number;
  profitFactor: number | null;
  expectancy: number | null;
  avgWin: number | null;
  avgLoss: number | null;
  avgR: number | null;
  avgWinR: number | null;
  avgLossR: number | null;
  expectancyR: number | null;
  maxDrawdown: number;
  maxDrawdownPct: number;
  bestTrade: number | null;
  worstTrade: number | null;
  avgHoldHours: number | null;
  currentStreak: number;
  longestWinStreak: number;
  longestLossStreak: number;
  payoffRatio: number | null;
}

export interface EquityPoint {
  date: string;
  equity: number;
  pnl: number;
  tradeId: string;
  symbol: string;
  drawdown: number;
}

export interface BreakdownItem {
  key: string;
  label: string;
  trades: number;
  winRate: number;
  totalPnl: number;
  avgPnl: number;
  avgR: number | null;
  profitFactor: number | null;
}

export interface DayPnl {
  date: string;
  pnl: number;
  trades: number;
  winRate: number;
}

export interface DateRangeFilter {
  from?: string;
  to?: string;
}

export interface TradeFilters {
  tradeType?: TradeType | "all";
  direction?: TradeDirection | "all";
  status?: TradeStatus | "all";
  setup?: string | "all";
  symbol?: string;
  search?: string;
  range?: DateRangeFilter;
}

export const TRADE_TYPE_LABELS: Record<TradeType, string> = {
  intraday: "Intraday",
  swing: "Swing",
  positional: "Positional",
};

export const EMOTION_OPTIONS: { value: EmotionTag; label: string }[] = [
  { value: "calm", label: "Calm" },
  { value: "confident", label: "Confident" },
  { value: "disciplined", label: "Disciplined" },
  { value: "fearful", label: "Fearful" },
  { value: "fomo", label: "FOMO" },
  { value: "revenge", label: "Revenge" },
  { value: "bored", label: "Bored" },
  { value: "euphoric", label: "Euphoric" },
];

export const COMMON_SETUPS = [
  "Breakout",
  "Pullback",
  "VWAP Bounce",
  "Opening Range",
  "Gap & Go",
  "Mean Reversion",
  "Trend Continuation",
  "Reversal",
  "Earnings Play",
  "Support/Resistance",
];
