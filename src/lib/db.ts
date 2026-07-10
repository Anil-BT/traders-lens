import Dexie, { type EntityTable } from "dexie";
import { v4 as uuid } from "uuid";
import type { Trade, TradeInput } from "./types";

const CURRENT_DB = "traders-lens";
/** Previous name — trades lived here before rebrand */
const LEGACY_DB = "pulse-journal";

class TradersLensDB extends Dexie {
  trades!: EntityTable<Trade, "id">;

  constructor(name: string) {
    super(name);
    this.version(1).stores({
      trades: "id, symbol, tradeType, status, entryDate, exitDate, setup, createdAt",
    });
  }
}

export const db = new TradersLensDB(CURRENT_DB);

let legacyMigrated = false;

/**
 * Copy trades from old IndexedDB name (`pulse-journal`) into `traders-lens`.
 * Safe to call multiple times (upserts by id).
 */
export async function migrateLegacyLocalDb(): Promise<number> {
  if (legacyMigrated || typeof indexedDB === "undefined") return 0;
  legacyMigrated = true;

  try {
    const databases = await indexedDB.databases?.();
    const hasLegacy =
      !databases || databases.some((d) => d.name === LEGACY_DB);
    if (databases && !hasLegacy) return 0;

    const legacy = new TradersLensDB(LEGACY_DB);
    await legacy.open();
    const oldTrades = await legacy.trades.toArray();
    if (oldTrades.length) {
      await db.trades.bulkPut(oldTrades);
    }
    legacy.close();
    return oldTrades.length;
  } catch (err) {
    console.warn("Legacy IndexedDB migration skipped:", err);
    return 0;
  }
}

export async function getAllTrades(): Promise<Trade[]> {
  await migrateLegacyLocalDb();
  return db.trades.orderBy("entryDate").reverse().toArray();
}

export async function getTrade(id: string): Promise<Trade | undefined> {
  await migrateLegacyLocalDb();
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
    strikePrice: input.strikePrice,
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
  await migrateLegacyLocalDb();
  await db.trades.clear();
  // Also wipe legacy DB so it can't re-import on next load
  try {
    const legacy = new TradersLensDB(LEGACY_DB);
    await legacy.open();
    await legacy.trades.clear();
    legacy.close();
  } catch {
    // ignore if legacy DB missing
  }
}

export async function bulkAddTrades(trades: Trade[]): Promise<void> {
  await db.trades.bulkPut(trades);
}

export async function exportTradesJson(): Promise<string> {
  const trades = await getAllTrades();
  return JSON.stringify(
    { version: 1, exportedAt: new Date().toISOString(), trades },
    null,
    2
  );
}

export async function importTradesJson(json: string): Promise<number> {
  const data = JSON.parse(json);
  const trades: Trade[] = data.trades ?? data;
  if (!Array.isArray(trades)) throw new Error("Invalid import file");
  await bulkAddTrades(trades);
  return trades.length;
}
