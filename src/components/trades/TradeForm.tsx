"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  COMMON_SETUPS,
  EMOTION_OPTIONS,
  TRADE_TYPE_LABELS,
  type Trade,
  type TradeDirection,
  type TradeInput,
  type TradeStatus,
  type TradeType,
} from "@/lib/types";
import { formatCurrency } from "@/lib/format";
import { useTrades } from "@/context/TradesContext";

function toLocalInputValue(iso?: string): string {
  if (!iso) {
    const d = new Date();
    d.setSeconds(0, 0);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromLocalInputValue(local: string): string {
  return new Date(local).toISOString();
}

interface Props {
  initial?: Trade;
  mode?: "create" | "edit";
  onSuccess?: () => void;
}

export function TradeForm({ initial, mode = "create", onSuccess }: Props) {
  const router = useRouter();
  const { createTrade, editTrade } = useTrades();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [symbol, setSymbol] = useState(initial?.symbol ?? "");
  const [direction, setDirection] = useState<TradeDirection>(
    initial?.direction ?? "long"
  );
  const [tradeType, setTradeType] = useState<TradeType>(
    initial?.tradeType ?? "intraday"
  );
  const [status, setStatus] = useState<TradeStatus>(
    initial?.status ?? "closed"
  );
  const [entryDate, setEntryDate] = useState(toLocalInputValue(initial?.entryDate));
  const [exitDate, setExitDate] = useState(
    toLocalInputValue(initial?.exitDate) || ""
  );
  const [entryPrice, setEntryPrice] = useState(
    initial?.entryPrice?.toString() ?? ""
  );
  const [exitPrice, setExitPrice] = useState(
    initial?.exitPrice?.toString() ?? ""
  );
  const [strikePrice, setStrikePrice] = useState(
    initial?.strikePrice?.toString() ?? ""
  );
  const [quantity, setQuantity] = useState(initial?.quantity?.toString() ?? "");
  const [stopLoss, setStopLoss] = useState(initial?.stopLoss?.toString() ?? "");
  const [takeProfit, setTakeProfit] = useState(
    initial?.takeProfit?.toString() ?? ""
  );
  const [fees, setFees] = useState(initial?.fees?.toString() ?? "0");
  const [riskAmount, setRiskAmount] = useState(
    initial?.riskAmount?.toString() ?? ""
  );
  const [setup, setSetup] = useState(initial?.setup ?? "");
  const [emotion, setEmotion] = useState(initial?.emotion ?? "");
  const [thesis, setThesis] = useState(initial?.thesis ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [tags, setTags] = useState(initial?.tags?.join(", ") ?? "");

  // Options-style: P&L = (exit − entry) × qty − fees for long and short
  const previewPnl = useMemo(() => {
    const ep = parseFloat(entryPrice);
    const xp = parseFloat(exitPrice);
    const q = parseFloat(quantity);
    const f = parseFloat(fees) || 0;
    if (!ep || !xp || !q || status === "open") return null;
    return (xp - ep) * q - f;
  }, [entryPrice, exitPrice, quantity, fees, status]);

  const inferredRisk = useMemo(() => {
    const ep = parseFloat(entryPrice);
    const sl = parseFloat(stopLoss);
    const q = parseFloat(quantity);
    if (!ep || !sl || !q) return null;
    const per = Math.abs(ep - sl);
    if (per <= 0) return null;
    return per * q;
  }, [entryPrice, stopLoss, quantity]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const ep = parseFloat(entryPrice);
    const q = parseFloat(quantity);
    if (!symbol.trim()) {
      setError("Symbol is required");
      return;
    }
    if (!ep || ep <= 0) {
      setError("Valid entry price is required");
      return;
    }
    if (!q || q <= 0) {
      setError("Valid quantity is required");
      return;
    }
    if (status === "closed" && !exitPrice) {
      setError("Exit price required for closed trades");
      return;
    }

    const input: TradeInput = {
      symbol: symbol.trim(),
      direction,
      tradeType,
      status,
      entryDate: fromLocalInputValue(entryDate),
      exitDate:
        status === "closed" && exitDate
          ? fromLocalInputValue(exitDate)
          : undefined,
      entryPrice: ep,
      exitPrice: status === "closed" ? parseFloat(exitPrice) : undefined,
      strikePrice: strikePrice ? parseFloat(strikePrice) : undefined,
      quantity: q,
      stopLoss: stopLoss ? parseFloat(stopLoss) : undefined,
      takeProfit: takeProfit ? parseFloat(takeProfit) : undefined,
      fees: fees ? parseFloat(fees) : 0,
      riskAmount: riskAmount
        ? parseFloat(riskAmount)
        : inferredRisk ?? undefined,
      setup: setup || undefined,
      emotion: emotion || undefined,
      thesis: thesis || undefined,
      notes: notes || undefined,
      tags: tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    };

    setSaving(true);
    try {
      if (mode === "edit" && initial) {
        await editTrade(initial.id, input);
        if (onSuccess) onSuccess();
        else router.push(`/trades/${initial.id}`);
      } else {
        await createTrade(input);
        if (onSuccess) onSuccess();
        else router.push("/trades");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save trade");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-8 max-w-3xl">
      {/* Trade style */}
      <section className="card p-6 space-y-5">
        <div>
          <h2 className="text-base font-semibold tracking-tight">Trade style</h2>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Choose how you held this position
          </p>
        </div>
        <div className="segmented w-full sm:w-auto flex!">
          {(Object.keys(TRADE_TYPE_LABELS) as TradeType[]).map((t) => (
            <button
              key={t}
              type="button"
              className={`flex-1 sm:flex-none ${tradeType === t ? "active" : ""}`}
              onClick={() => setTradeType(t)}
            >
              {TRADE_TYPE_LABELS[t]}
            </button>
          ))}
        </div>
        <p className="text-xs text-[var(--text-tertiary)] leading-relaxed">
          {tradeType === "intraday" &&
            "Same-session entries & exits. Time-of-day analytics will include this trade."}
          {tradeType === "swing" &&
            "Held days to a few weeks. Overnight risk and hold-duration analysis apply."}
          {tradeType === "positional" &&
            "Multi-week to multi-month holds. Track thesis and larger risk units."}
        </p>
      </section>

      {/* Core */}
      <section className="card p-6 space-y-5">
        <h2 className="text-base font-semibold tracking-tight">Position</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Symbol</label>
            <input
              className="input"
              placeholder="AAPL"
              value={symbol}
              onChange={(e) => setSymbol(e.target.value.toUpperCase())}
              required
            />
          </div>
          <div>
            <label className="label">Direction</label>
            <div className="segmented w-full flex!">
              <button
                type="button"
                className={`flex-1 ${direction === "long" ? "active" : ""}`}
                onClick={() => setDirection("long")}
              >
                Long
              </button>
              <button
                type="button"
                className={`flex-1 ${direction === "short" ? "active" : ""}`}
                onClick={() => setDirection("short")}
              >
                Short
              </button>
            </div>
          </div>
          <div>
            <label className="label">Status</label>
            <div className="segmented w-full flex!">
              <button
                type="button"
                className={`flex-1 ${status === "closed" ? "active" : ""}`}
                onClick={() => setStatus("closed")}
              >
                Closed
              </button>
              <button
                type="button"
                className={`flex-1 ${status === "open" ? "active" : ""}`}
                onClick={() => setStatus("open")}
              >
                Open
              </button>
            </div>
          </div>
          <div>
            <label className="label">Quantity (shares)</label>
            <input
              className="input"
              type="number"
              min="0"
              step="any"
              placeholder="100"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              required
            />
          </div>
        </div>
      </section>

      {/* Prices & timing */}
      <section className="card p-6 space-y-5">
        <h2 className="text-base font-semibold tracking-tight">
          Prices & timing
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Entry date & time</label>
            <input
              className="input"
              type="datetime-local"
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="label">Entry price (premium)</label>
            <input
              className="input"
              type="number"
              min="0"
              step="any"
              placeholder="0.00"
              value={entryPrice}
              onChange={(e) => setEntryPrice(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="label">Strike price</label>
            <input
              className="input"
              type="number"
              min="0"
              step="any"
              placeholder="e.g. 24500"
              value={strikePrice}
              onChange={(e) => setStrikePrice(e.target.value)}
            />
          </div>
          {status === "closed" && (
            <>
              <div>
                <label className="label">Exit date & time</label>
                <input
                  className="input"
                  type="datetime-local"
                  value={exitDate}
                  onChange={(e) => setExitDate(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="label">Exit price (premium)</label>
                <input
                  className="input"
                  type="number"
                  min="0"
                  step="any"
                  placeholder="0.00"
                  value={exitPrice}
                  onChange={(e) => setExitPrice(e.target.value)}
                  required
                />
              </div>
            </>
          )}
          <div>
            <label className="label">Stop loss</label>
            <input
              className="input"
              type="number"
              min="0"
              step="any"
              placeholder="Optional"
              value={stopLoss}
              onChange={(e) => setStopLoss(e.target.value)}
            />
          </div>
          <div>
            <label className="label">Take profit</label>
            <input
              className="input"
              type="number"
              min="0"
              step="any"
              placeholder="Optional"
              value={takeProfit}
              onChange={(e) => setTakeProfit(e.target.value)}
            />
          </div>
          <div>
            <label className="label">Fees / commissions</label>
            <input
              className="input"
              type="number"
              min="0"
              step="any"
              value={fees}
              onChange={(e) => setFees(e.target.value)}
            />
          </div>
          <div>
            <label className="label">
              Risk amount (1R){" "}
              {inferredRisk != null && !riskAmount && (
                <span className="normal-case tracking-normal font-normal">
                  · auto {formatCurrency(inferredRisk, { signed: false })}
                </span>
              )}
            </label>
            <input
              className="input"
              type="number"
              min="0"
              step="any"
              placeholder={
                inferredRisk != null
                  ? `Auto: ${inferredRisk.toFixed(2)}`
                  : "Dollar risk at entry"
              }
              value={riskAmount}
              onChange={(e) => setRiskAmount(e.target.value)}
            />
          </div>
        </div>

        {previewPnl != null && (
          <div
            className="rounded-xl px-4 py-3 text-sm font-medium"
            style={{
              background:
                previewPnl >= 0 ? "var(--profit-soft)" : "var(--loss-soft)",
              color: previewPnl >= 0 ? "var(--profit)" : "var(--loss)",
            }}
          >
            Estimated P&L: {formatCurrency(previewPnl)}
          </div>
        )}
      </section>

      {/* Context */}
      <section className="card p-6 space-y-5">
        <h2 className="text-base font-semibold tracking-tight">
          Context & psychology
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Setup</label>
            <input
              className="input"
              list="setups"
              placeholder="Breakout, Pullback…"
              value={setup}
              onChange={(e) => setSetup(e.target.value)}
            />
            <datalist id="setups">
              {COMMON_SETUPS.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="label">Emotion</label>
            <select
              className="select"
              value={emotion}
              onChange={(e) => setEmotion(e.target.value)}
            >
              <option value="">— Select —</option>
              {EMOTION_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="label">Tags (comma separated)</label>
            <input
              className="input"
              placeholder="high-volume, news, A+ setup"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
            />
          </div>
          {(tradeType === "swing" || tradeType === "positional") && (
            <div className="sm:col-span-2">
              <label className="label">Thesis</label>
              <textarea
                className="textarea"
                placeholder="Why this trade? Catalyst, structure, invalidation…"
                value={thesis}
                onChange={(e) => setThesis(e.target.value)}
              />
            </div>
          )}
          <div className="sm:col-span-2">
            <label className="label">Notes / review</label>
            <textarea
              className="textarea"
              placeholder="What went well? What would you change?"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </div>
      </section>

      {error && (
        <div
          className="rounded-xl px-4 py-3 text-sm"
          style={{ background: "var(--loss-soft)", color: "var(--loss)" }}
        >
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving
            ? "Saving…"
            : mode === "edit"
              ? "Update trade"
              : "Save trade"}
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => router.back()}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
