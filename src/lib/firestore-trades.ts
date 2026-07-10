import {
  collection,
  deleteDoc,
  doc,
  getDocsFromServer,
  query,
  setDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { v4 as uuid } from "uuid";
import { getFirebaseAuth, getFirebaseDb } from "./firebase";
import type { Trade, TradeInput } from "./types";

const COLLECTION = "trades";

function stripUndefined<T extends Record<string, unknown>>(obj: T): T {
  const out = { ...obj };
  for (const key of Object.keys(out)) {
    if (out[key] === undefined) delete out[key];
  }
  return out;
}

function tradeToDoc(trade: Trade, userId: string) {
  return stripUndefined({
    id: trade.id,
    userId,
    symbol: trade.symbol,
    direction: trade.direction,
    tradeType: trade.tradeType,
    status: trade.status,
    entryDate: trade.entryDate,
    exitDate: trade.exitDate,
    entryPrice: trade.entryPrice,
    exitPrice: trade.exitPrice,
    strikePrice: trade.strikePrice,
    quantity: trade.quantity,
    stopLoss: trade.stopLoss,
    takeProfit: trade.takeProfit,
    fees: trade.fees ?? 0,
    setup: trade.setup,
    tags: trade.tags ?? [],
    emotion: trade.emotion,
    notes: trade.notes,
    thesis: trade.thesis,
    riskAmount: trade.riskAmount,
    createdAt: trade.createdAt,
    updatedAt: trade.updatedAt,
  });
}

function docToTrade(data: Record<string, unknown>, docId: string): Trade {
  return {
    id: docId,
    symbol: String(data.symbol ?? ""),
    direction: data.direction as Trade["direction"],
    tradeType: data.tradeType as Trade["tradeType"],
    status: data.status as Trade["status"],
    entryDate: String(data.entryDate ?? ""),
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
    createdAt: String(data.createdAt ?? new Date().toISOString()),
    updatedAt: String(data.updatedAt ?? new Date().toISOString()),
  };
}

function isPermissionDenied(err: unknown): boolean {
  return (
    !!err &&
    typeof err === "object" &&
    "code" in err &&
    String((err as { code: string }).code) === "permission-denied"
  );
}

async function ensureAuth(userId: string): Promise<void> {
  const auth = getFirebaseAuth();
  const cu = auth.currentUser;
  if (!cu) throw new Error("Not signed in — sign in again");
  if (cu.uid !== userId) {
    throw new Error(`Auth mismatch: expected ${userId}, got ${cu.uid}`);
  }
  await cu.getIdToken(true);
}

/** Always read from server (not local cache). */
export async function firestoreGetTrades(userId: string): Promise<Trade[]> {
  await ensureAuth(userId);
  const db = getFirebaseDb();
  const q = query(collection(db, COLLECTION), where("userId", "==", userId));
  const snap = await getDocsFromServer(q);

  return snap.docs
    .map((d) => docToTrade(d.data() as Record<string, unknown>, d.id))
    .sort((a, b) => (a.entryDate < b.entryDate ? 1 : -1));
}

export async function firestoreAddTrade(
  userId: string,
  input: TradeInput
): Promise<Trade> {
  await ensureAuth(userId);
  const now = new Date().toISOString();
  const id = uuid();
  const trade: Trade = {
    id,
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
  try {
    await setDoc(doc(db, COLLECTION, id), tradeToDoc(trade, userId));
  } catch (err: unknown) {
    if (isPermissionDenied(err)) {
      throw new Error(
        "Create denied by Firestore rules. Check rules are published and userId matches your Auth UID."
      );
    }
    throw err;
  }
  return trade;
}

export async function firestoreUpdateTrade(
  userId: string,
  id: string,
  patch: Partial<TradeInput>,
  existing: Trade
): Promise<Trade> {
  await ensureAuth(userId);
  const updated: Trade = {
    ...existing,
    ...patch,
    id,
    symbol: (patch.symbol ?? existing.symbol).toUpperCase().trim(),
    fees: patch.fees ?? existing.fees,
    tags: patch.tags ?? existing.tags,
    updatedAt: new Date().toISOString(),
  };
  const db = getFirebaseDb();
  try {
    await setDoc(doc(db, COLLECTION, id), tradeToDoc(updated, userId));
  } catch (err: unknown) {
    if (isPermissionDenied(err)) {
      throw new Error("Update denied by Firestore rules.");
    }
    throw err;
  }
  return updated;
}

/**
 * Permanently delete trade(s) from Firestore.
 * No soft-delete (soft-delete was rewriting docs and could make data "come back").
 */
export async function firestoreDeleteTrade(
  userId: string,
  id: string
): Promise<void> {
  await ensureAuth(userId);
  const db = getFirebaseDb();

  // Find among this user's server-side docs only
  const q = query(collection(db, COLLECTION), where("userId", "==", userId));
  const snap = await getDocsFromServer(q);
  const matches = snap.docs.filter(
    (d) => d.id === id || String(d.data().id ?? "") === id
  );

  if (matches.length === 0) {
    // Already gone on server
    return;
  }

  const errors: string[] = [];
  for (const d of matches) {
    try {
      await deleteDoc(doc(db, COLLECTION, d.id));
    } catch (err: unknown) {
      if (isPermissionDenied(err)) {
        const stored = String(d.data().userId ?? "missing");
        errors.push(
          `doc ${d.id}: permission-denied (stored userId=${stored}, your uid=${userId})`
        );
      } else {
        errors.push(
          `doc ${d.id}: ${err instanceof Error ? err.message : String(err)}`
        );
      }
    }
  }

  if (errors.length) {
    throw new Error(
      `Delete failed. ${errors.join("; ")}. ` +
        `Publish firestore.rules and ensure userId on each trade equals your Auth UID. ` +
        `Do not rely on soft-delete — fix rules so hard delete works.`
    );
  }
}

/** Permanently delete every trade owned by this user (server read + hard delete). */
export async function firestoreClearTrades(userId: string): Promise<void> {
  await ensureAuth(userId);
  const db = getFirebaseDb();
  const q = query(collection(db, COLLECTION), where("userId", "==", userId));
  const snap = await getDocsFromServer(q);

  if (snap.empty) return;

  for (let i = 0; i < snap.docs.length; i += 400) {
    const batch = writeBatch(db);
    for (const d of snap.docs.slice(i, i + 400)) {
      batch.delete(d.ref);
    }
    try {
      await batch.commit();
    } catch (err: unknown) {
      if (isPermissionDenied(err)) {
        // Fall back to one-by-one for clearer errors
        for (const d of snap.docs.slice(i, i + 400)) {
          await firestoreDeleteTrade(userId, d.id);
        }
      } else {
        throw err;
      }
    }
  }
}

export async function firestoreBulkUpsert(
  userId: string,
  trades: Trade[]
): Promise<number> {
  await ensureAuth(userId);
  const db = getFirebaseDb();
  let count = 0;
  for (let i = 0; i < trades.length; i += 400) {
    const batch = writeBatch(db);
    for (const t of trades.slice(i, i + 400)) {
      const id = t.id || uuid();
      const trade: Trade = {
        ...t,
        id,
        symbol: t.symbol.toUpperCase().trim(),
        tags: t.tags ?? [],
        fees: t.fees ?? 0,
      };
      batch.set(doc(db, COLLECTION, id), tradeToDoc(trade, userId));
      count += 1;
    }
    await batch.commit();
  }
  return count;
}
