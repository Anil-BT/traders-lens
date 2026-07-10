import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  setDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { v4 as uuid } from "uuid";
import { getFirebaseDb } from "./firebase";
import type { Trade, TradeInput } from "./types";

const COLLECTION = "trades";

/** Firestore rejects `undefined` field values — strip them. */
function stripUndefined<T extends Record<string, unknown>>(obj: T): T {
  const out = { ...obj };
  for (const key of Object.keys(out)) {
    if (out[key] === undefined) {
      delete out[key];
    }
  }
  return out;
}

function tradeToDoc(trade: Trade, userId: string) {
  return stripUndefined({
    ...trade,
    userId,
    tags: trade.tags ?? [],
    fees: trade.fees ?? 0,
  });
}

function docToTrade(data: Record<string, unknown>): Trade {
  return {
    id: String(data.id),
    symbol: String(data.symbol),
    direction: data.direction as Trade["direction"],
    tradeType: data.tradeType as Trade["tradeType"],
    status: data.status as Trade["status"],
    entryDate: String(data.entryDate),
    exitDate: data.exitDate ? String(data.exitDate) : undefined,
    entryPrice: Number(data.entryPrice),
    exitPrice: data.exitPrice != null ? Number(data.exitPrice) : undefined,
    strikePrice:
      data.strikePrice != null ? Number(data.strikePrice) : undefined,
    quantity: Number(data.quantity),
    stopLoss: data.stopLoss != null ? Number(data.stopLoss) : undefined,
    takeProfit: data.takeProfit != null ? Number(data.takeProfit) : undefined,
    fees: Number(data.fees ?? 0),
    setup: data.setup ? String(data.setup) : undefined,
    tags: Array.isArray(data.tags) ? (data.tags as string[]) : [],
    emotion: data.emotion ? String(data.emotion) : undefined,
    notes: data.notes ? String(data.notes) : undefined,
    thesis: data.thesis ? String(data.thesis) : undefined,
    riskAmount: data.riskAmount != null ? Number(data.riskAmount) : undefined,
    createdAt: String(data.createdAt),
    updatedAt: String(data.updatedAt),
  };
}

export async function firestoreGetTrades(userId: string): Promise<Trade[]> {
  const db = getFirebaseDb();
  const q = query(collection(db, COLLECTION), where("userId", "==", userId));
  const snap = await getDocs(q);
  const trades = snap.docs.map((d) => docToTrade(d.data() as Record<string, unknown>));
  return trades.sort((a, b) => (a.entryDate < b.entryDate ? 1 : -1));
}

export async function firestoreAddTrade(
  userId: string,
  input: TradeInput
): Promise<Trade> {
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
  const db = getFirebaseDb();
  await setDoc(doc(db, COLLECTION, trade.id), tradeToDoc(trade, userId));
  return trade;
}

export async function firestoreUpdateTrade(
  userId: string,
  id: string,
  patch: Partial<TradeInput>,
  existing: Trade
): Promise<Trade> {
  const updated: Trade = {
    ...existing,
    ...patch,
    symbol: (patch.symbol ?? existing.symbol).toUpperCase().trim(),
    fees: patch.fees ?? existing.fees,
    tags: patch.tags ?? existing.tags,
    updatedAt: new Date().toISOString(),
  };
  const db = getFirebaseDb();
  await setDoc(doc(db, COLLECTION, id), tradeToDoc(updated, userId));
  return updated;
}

export async function firestoreDeleteTrade(
  userId: string,
  id: string
): Promise<void> {
  void userId; // enforced by security rules
  const db = getFirebaseDb();
  await deleteDoc(doc(db, COLLECTION, id));
}

export async function firestoreClearTrades(userId: string): Promise<void> {
  const trades = await firestoreGetTrades(userId);
  const db = getFirebaseDb();
  // Batch in chunks of 400
  for (let i = 0; i < trades.length; i += 400) {
    const batch = writeBatch(db);
    const slice = trades.slice(i, i + 400);
    for (const t of slice) {
      batch.delete(doc(db, COLLECTION, t.id));
    }
    await batch.commit();
  }
}

export async function firestoreBulkUpsert(
  userId: string,
  trades: Trade[]
): Promise<number> {
  const db = getFirebaseDb();
  let count = 0;
  for (let i = 0; i < trades.length; i += 400) {
    const batch = writeBatch(db);
    const slice = trades.slice(i, i + 400);
    for (const t of slice) {
      const trade: Trade = {
        ...t,
        symbol: t.symbol.toUpperCase().trim(),
        tags: t.tags ?? [],
        fees: t.fees ?? 0,
        id: t.id || uuid(),
      };
      batch.set(doc(db, COLLECTION, trade.id), tradeToDoc(trade, userId));
      count += 1;
    }
    await batch.commit();
  }
  return count;
}

export async function firestoreSeedDemo(
  userId: string,
  trades: Trade[]
): Promise<void> {
  await firestoreClearTrades(userId);
  await firestoreBulkUpsert(userId, trades);
}
