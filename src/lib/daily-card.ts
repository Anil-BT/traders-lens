import { format, parseISO } from "date-fns";
import type { ComputedTrade } from "./types";
import { formatCurrency } from "./format";

const FONT =
  "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', system-ui, sans-serif";
const MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace";

const C = {
  bg: "#f5f5f7",
  card: "#ffffff",
  ink: "#1d1d1f",
  secondary: "#6e6e73",
  tertiary: "#86868b",
  line: "rgba(0,0,0,0.08)",
  profit: "#1d9e4a",
  profitSoft: "rgba(29, 158, 74, 0.12)",
  loss: "#e12d39",
  lossSoft: "rgba(225, 45, 57, 0.1)",
  long: "#0071e3",
  longSoft: "rgba(0, 113, 227, 0.1)",
  short: "#bf5af2",
  shortSoft: "rgba(191, 90, 242, 0.12)",
};

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function pill(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  bg: string,
  fg: string,
  opts?: { padX?: number; font?: string }
) {
  const padX = opts?.padX ?? 10;
  ctx.font = opts?.font ?? `600 11px ${FONT}`;
  const tw = ctx.measureText(text).width;
  const w = tw + padX * 2;
  const h = 22;
  roundRect(ctx, x, y - h + 4, w, h, 11);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.fillStyle = fg;
  ctx.textBaseline = "middle";
  ctx.fillText(text, x + padX, y - h / 2 + 4);
  ctx.textBaseline = "alphabetic";
  return w;
}

/**
 * "Report by" + header-style logo: dark tile + lens + "Traders Lens"
 * Centered at (centerX, baselineY).
 */
function drawReportByLogo(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  baselineY: number
) {
  const tile = 28;
  const gapAfterPrefix = 8;
  const gapAfterTile = 10;

  ctx.font = `500 14px ${FONT}`;
  const prefix = "Report by";
  const prefixW = ctx.measureText(prefix + " ").width;

  ctx.font = `600 15px ${FONT}`;
  const tradersW = ctx.measureText("Traders ").width;
  ctx.font = `500 15px ${FONT}`;
  const lensW = ctx.measureText("Lens").width;
  const wordmarkW = tradersW + lensW;

  const totalW = prefixW + gapAfterPrefix + tile + gapAfterTile + wordmarkW;
  let cursor = centerX - totalW / 2;
  const textBaseline = baselineY;
  const tileY = baselineY - tile + 6;

  // "Report by"
  ctx.textAlign = "left";
  ctx.fillStyle = "#6e6e73";
  ctx.font = `500 14px ${FONT}`;
  ctx.fillText(prefix, cursor, textBaseline);
  cursor += prefixW + gapAfterPrefix;

  // Dark tile
  roundRect(ctx, cursor, tileY, tile, tile, 9);
  ctx.fillStyle = "#1d1d1f";
  ctx.fill();

  // Lens mark
  const lcx = cursor + tile / 2;
  const lcy = tileY + tile / 2;
  const s = tile / 32;
  ctx.save();
  ctx.translate(lcx - 16 * s, lcy - 16 * s);
  ctx.scale(s, s);
  ctx.strokeStyle = "#f5f5f7";
  ctx.fillStyle = "#f5f5f7";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(16, 16, 14.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.arc(16, 16, 10.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 0.9;
  ctx.lineWidth = 1.15;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(16, 8.2);
  ctx.lineTo(22.2, 11.8);
  ctx.lineTo(22.2, 20.2);
  ctx.lineTo(16, 23.8);
  ctx.lineTo(9.8, 20.2);
  ctx.lineTo(9.8, 11.8);
  ctx.closePath();
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.arc(16, 16, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1d1d1f";
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.arc(14.4, 14.4, 1.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = "#f5f5f7";
  ctx.lineWidth = 1.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(24.5, 24.5);
  ctx.lineTo(27.2, 27.2);
  ctx.stroke();
  ctx.restore();

  cursor += tile + gapAfterTile;

  // Wordmark
  ctx.fillStyle = "#1d1d1f";
  ctx.font = `600 15px ${FONT}`;
  ctx.fillText("Traders ", cursor, textBaseline);
  cursor += tradersW;
  ctx.fillStyle = "#6e6e73";
  ctx.font = `500 15px ${FONT}`;
  ctx.fillText("Lens", cursor, textBaseline);
}

export type DailyCardOptions = {
  filename?: string;
  /** Trader display name shown at top of the report */
  traderName?: string;
};

/**
 * Draw a rich light-theme daily P&L card and download as PNG.
 */
export function downloadDailyTradeCard(
  dateKey: string,
  trades: ComputedTrade[],
  opts?: DailyCardOptions
): void {
  const closed = [...trades]
    .filter((t) => t.pnl !== null)
    .sort((a, b) => (a.exitDate! > b.exitDate! ? 1 : -1));

  const totalPnl = closed.reduce((s, t) => s + (t.pnl ?? 0), 0);
  const winners = closed.filter((t) => (t.pnl ?? 0) > 0).length;
  const losers = closed.filter((t) => (t.pnl ?? 0) < 0).length;
  const winRate = closed.length ? (winners / closed.length) * 100 : 0;
  const dateLabel = format(parseISO(dateKey), "EEEE, d MMMM yyyy");
  const isProfit = totalPnl >= 0;
  const traderName = (opts?.traderName || "Trader").trim();

  const outerPad = 28;
  const cardPad = 36;
  const headerH = 200;
  const statsH = 72;
  const tableHeadH = 40;
  const rowH = 52;
  const footerH = 56;
  const emptyH = 64;
  const tableBodyH = closed.length ? closed.length * rowH : emptyH;

  const cardW = 860;
  const cardH =
    cardPad + headerH + statsH + 16 + tableHeadH + tableBodyH + footerH + cardPad;

  const width = cardW + outerPad * 2;
  const height = cardH + outerPad * 2;

  const canvas = document.createElement("canvas");
  const scale = 2;
  canvas.width = width * scale;
  canvas.height = height * scale;
  const rawCtx = canvas.getContext("2d");
  if (!rawCtx) return;
  const ctx: CanvasRenderingContext2D = rawCtx;
  ctx.scale(scale, scale);

  // Page background
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, "#eef0f4");
  bgGrad.addColorStop(0.5, "#f5f5f7");
  bgGrad.addColorStop(1, "#e8eaf0");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = isProfit
    ? "rgba(29, 158, 74, 0.06)"
    : "rgba(225, 45, 57, 0.06)";
  ctx.beginPath();
  ctx.ellipse(width * 0.85, outerPad + 40, 160, 100, 0, 0, Math.PI * 2);
  ctx.fill();

  const cx = outerPad;
  const cy = outerPad;

  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.12)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 12;
  roundRect(ctx, cx, cy, cardW, cardH, 28);
  ctx.fillStyle = C.card;
  ctx.fill();
  ctx.restore();

  roundRect(ctx, cx, cy, cardW, cardH, 28);
  ctx.strokeStyle = "rgba(0,0,0,0.06)";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.save();
  roundRect(ctx, cx, cy, cardW, 6, 28);
  ctx.clip();
  ctx.fillStyle = isProfit ? C.profit : C.loss;
  ctx.fillRect(cx, cy, cardW, 10);
  ctx.restore();

  let x = cx + cardPad;
  let y = cy + cardPad + 10;
  const contentW = cardW - cardPad * 2;
  const right = cx + cardW - cardPad;
  const midX = cx + cardW / 2;

  // ── Person name (centered, large) ──
  ctx.fillStyle = C.ink;
  ctx.font = `700 40px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillText(traderName, midX, y + 12);

  // ── "Report by" + header-style logo wordmark ──
  y += 52;
  drawReportByLogo(ctx, midX, y);

  y += 36;

  // Date
  ctx.fillStyle = C.secondary;
  ctx.font = `500 13px ${FONT}`;
  ctx.fillText(dateLabel, x, y);

  y += 36;
  ctx.fillStyle = C.ink;
  ctx.font = `600 40px ${FONT}`;
  ctx.fillText("Day P&L", x, y);

  ctx.fillStyle = isProfit ? C.profit : C.loss;
  ctx.font = `700 40px ${FONT}`;
  ctx.textAlign = "right";
  ctx.fillText(formatCurrency(totalPnl), right, y);
  ctx.textAlign = "left";

  y += 28;
  pill(
    ctx,
    isProfit
      ? "PROFITABLE SESSION"
      : totalPnl < 0
        ? "LOSS SESSION"
        : "FLAT SESSION",
    x,
    y,
    isProfit ? C.profitSoft : totalPnl < 0 ? C.lossSoft : "rgba(0,0,0,0.06)",
    isProfit ? C.profit : totalPnl < 0 ? C.loss : C.secondary,
    { font: `700 10px ${FONT}`, padX: 12 }
  );

  y += 36;

  // Stats
  const statW = (contentW - 24) / 3;
  const stats = [
    { label: "TRADES", value: String(closed.length), color: C.ink },
    {
      label: "WIN RATE",
      value: closed.length ? `${winRate.toFixed(0)}%` : "—",
      color: winRate >= 50 ? C.profit : C.ink,
    },
    { label: "W / L", value: `${winners} / ${losers}`, color: C.ink },
  ];

  stats.forEach((s, i) => {
    const sx = x + i * (statW + 12);
    roundRect(ctx, sx, y, statW, 64, 16);
    ctx.fillStyle = C.bg;
    ctx.fill();
    ctx.fillStyle = C.tertiary;
    ctx.font = `600 10px ${FONT}`;
    ctx.fillText(s.label, sx + 16, y + 22);
    ctx.fillStyle = s.color;
    ctx.font = `600 22px ${FONT}`;
    ctx.fillText(s.value, sx + 16, y + 48);
  });

  y += statsH + 20;

  // Table — fixed column slots (symbol wider, others equal-ish, no overlap)
  roundRect(ctx, x, y, contentW, tableHeadH + tableBodyH, 16);
  ctx.fillStyle = C.bg;
  ctx.fill();

  const tablePad = 20;
  const tableLeft = x + tablePad;
  const tableRight = right - tablePad;
  const tableInnerW = tableRight - tableLeft;

  // Column start positions as fractions of table width
  // Symbol gets ~28% width; side/strike/entry/exit/pnl share the rest evenly
  const col = {
    symbol: tableLeft,
    side: tableLeft + tableInnerW * 0.30,
    strike: tableLeft + tableInnerW * 0.44,
    entry: tableLeft + tableInnerW * 0.58,
    exit: tableLeft + tableInnerW * 0.72,
    pnl: tableRight,
  };
  const symbolMaxW = col.side - col.symbol - 12;

  function fitText(
    text: string,
    maxWidth: number,
    font: string
  ): string {
    ctx.font = font;
    if (ctx.measureText(text).width <= maxWidth) return text;
    let t = text;
    while (t.length > 1 && ctx.measureText(t + "…").width > maxWidth) {
      t = t.slice(0, -1);
    }
    return t + "…";
  }

  ctx.fillStyle = C.tertiary;
  ctx.font = `600 10px ${FONT}`;
  const hy = y + 26;
  const headers: { label: string; cx: number; align?: "right" }[] = [
    { label: "SYMBOL", cx: col.symbol },
    { label: "SIDE", cx: col.side },
    { label: "STRIKE", cx: col.strike },
    { label: "ENTRY", cx: col.entry },
    { label: "EXIT", cx: col.exit },
    { label: "P&L", cx: col.pnl, align: "right" },
  ];
  for (const h of headers) {
    if (h.align === "right") {
      ctx.textAlign = "right";
      ctx.fillText(h.label, h.cx, hy);
      ctx.textAlign = "left";
    } else {
      ctx.fillText(h.label, h.cx, hy);
    }
  }

  ctx.strokeStyle = C.line;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 12, y + tableHeadH);
  ctx.lineTo(x + contentW - 12, y + tableHeadH);
  ctx.stroke();

  const ry = y + tableHeadH;

  if (!closed.length) {
    ctx.fillStyle = C.secondary;
    ctx.font = `500 14px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillText("No closed trades on this date", x + contentW / 2, ry + 38);
    ctx.textAlign = "left";
  } else {
    closed.forEach((t, i) => {
      const rowTop = ry + i * rowH;
      if (i % 2 === 1) {
        ctx.fillStyle = "rgba(255,255,255,0.7)";
        ctx.fillRect(x + 8, rowTop, contentW - 16, rowH);
      }
      if (i > 0) {
        ctx.strokeStyle = C.line;
        ctx.beginPath();
        ctx.moveTo(x + 16, rowTop);
        ctx.lineTo(x + contentW - 16, rowTop);
        ctx.stroke();
      }

      const midY = rowTop + rowH / 2 + 5;
      const symbolFont = `600 14px ${FONT}`;

      ctx.fillStyle = C.ink;
      ctx.font = symbolFont;
      ctx.fillText(fitText(t.symbol, symbolMaxW, symbolFont), col.symbol, midY);

      const isLong = t.direction === "long";
      pill(
        ctx,
        isLong ? "LONG" : "SHORT",
        col.side,
        midY + 6,
        isLong ? C.longSoft : C.shortSoft,
        isLong ? C.long : C.short,
        { font: `700 10px ${FONT}`, padX: 8 }
      );

      ctx.fillStyle = C.secondary;
      ctx.font = `500 13px ${MONO}`;
      ctx.fillText(
        t.strikePrice != null
          ? t.strikePrice.toLocaleString("en-IN")
          : "—",
        col.strike,
        midY
      );
      ctx.fillText(t.entryPrice.toFixed(2), col.entry, midY);
      ctx.fillText((t.exitPrice ?? 0).toFixed(2), col.exit, midY);

      const pnl = t.pnl ?? 0;
      ctx.fillStyle = pnl > 0 ? C.profit : pnl < 0 ? C.loss : C.secondary;
      ctx.font = `600 13px ${MONO}`;
      ctx.textAlign = "right";
      ctx.fillText(formatCurrency(pnl), col.pnl, midY);
      ctx.textAlign = "left";
    });
  }

  const fy = cy + cardH - cardPad + 4;
  ctx.strokeStyle = C.line;
  ctx.beginPath();
  ctx.moveTo(x, fy - 20);
  ctx.lineTo(right, fy - 20);
  ctx.stroke();

  ctx.fillStyle = C.tertiary;
  ctx.font = `500 11px ${FONT}`;
  ctx.fillText(`Prepared for ${traderName}`, x, fy);
  ctx.textAlign = "right";
  ctx.fillText("All figures in INR (₹)", right, fy);
  ctx.textAlign = "left";

  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = opts?.filename ?? `traders-lens-${dateKey}.png`;
    a.click();
    URL.revokeObjectURL(url);
  }, "image/png");
}
