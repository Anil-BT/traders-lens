import Dexie, { type EntityTable } from "dexie";
import { v4 as uuid } from "uuid";
import type { Trade, TradeInput } from "./types";

class TradersLensDB extends Dexie {
  trades!: EntityTable<Trade, "id">;

  constructor() {
    super("traders-lens");
    this.version(1).stores({
      trades: "id, symbol, tradeType, status, entryDate, exitDate, setup, createdAt",
    });
  }
}

export const db = new TradersLensDB();

export async function getAllTrades(): Promise<Trade[]> {
  return db.trades.orderBy("entryDate").reverse().toArray();
}

export async function getTrade(id: string): Promise<Trade | undefined> {
  return db.trades.get(id);
}

export async function addTrade(input: TradeInput): Promise<Trade> {
  const now = new Date().toISOString();
  const trade: Trade = {
    id: uuid(),
    symbol: input.symbol.toUpperCase().trim(),
    direction: input.direction,
    tradeType: input.tradeType,
    status: input.status,
    entryDate: input.entryDate,
    exitDate: input.exitDate,
    entryPrice: input.entryPrice,
    exitPrice: input.exitPrice,
    quantity: input.quantity,
    stopLoss: input.stopLoss,
    takeProfit: input.takeProfit,
    fees: input.fees ?? 0,
    setup: input.setup,
    tags: input.tags ?? [],
    emotion: input.emotion,
    notes: input.notes,
    thesis: input.thesis,
    riskAmount: input.riskAmount,
    createdAt: now,
    updatedAt: now,
  };
  await db.trades.add(trade);
  return trade;
}

export async function updateTrade(
  id: string,
  patch: Partial<TradeInput>
): Promise<Trade | undefined> {
  const existing = await db.trades.get(id);
  if (!existing) return undefined;
  const updated: Trade = {
    ...existing,
    ...patch,
    symbol: (patch.symbol ?? existing.symbol).toUpperCase().trim(),
    fees: patch.fees ?? existing.fees,
    tags: patch.tags ?? existing.tags,
    updatedAt: new Date().toISOString(),
  };
  await db.trades.put(updated);
  return updated;
}

export async function deleteTrade(id: string): Promise<void> {
  await db.trades.delete(id);
}

export async function clearAllTrades(): Promise<void> {
  await db.trades.clear();
}

export async function bulkAddTrades(trades: Trade[]): Promise<void> {
  await db.trades.bulkPut(trades);
}

export async function exportTradesJson(): Promise<string> {
  const trades = await getAllTrades();
  return JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), trades }, null, 2);
}

export async function importTradesJson(json: string): Promise<number> {
  const data = JSON.parse(json);
  const trades: Trade[] = data.trades ?? data;
  if (!Array.isArray(trades)) throw new Error("Invalid import file");
  await bulkAddTrades(trades);
  return trades.length;
}
