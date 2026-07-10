# Traders Lens

A local-first trading journal with an Apple-inspired black & white interface. Built for **intraday**, **swing**, and **positional** traders who want risk-adjusted metrics—not just raw P&L.

<p align="left">
  <img src="public/logo.svg" alt="Traders Lens logo" width="72" height="72" />
</p>

![Next.js](https://img.shields.io/badge/Next.js-16-black) ![TypeScript](https://img.shields.io/badge/TypeScript-5-blue) ![Local--first](https://img.shields.io/badge/data-IndexedDB-lightgrey)

## Brand

**Traders Lens** — focus your process, see your edge.

The mark is a monochrome camera lens / aperture with a focus tick: clarity, precision, and deliberate review.

| Asset | Path |
|-------|------|
| App icon (favicon) | `src/app/icon.svg` |
| Logo (dark tile) | `public/logo.svg` |
| Logo (light tile) | `public/logo-light.svg` |
| React mark + wordmark | `src/components/brand/Logo.tsx` |

## Why Traders Lens

Most journals dump spreadsheets on you. Traders Lens focuses on what actually improves trading:

| Metric | Why it matters |
|--------|----------------|
| **Expectancy** | Your average $ edge per trade |
| **R-multiples** | Risk-normalized outcomes (comparable across sizes) |
| **Profit factor** | Gross wins ÷ gross losses |
| **Max drawdown** | Pain tolerance & risk of ruin signal |
| **Win rate × payoff** | The two levers of expectancy |
| **Hold-time analysis** | Cutting winners early vs holding losers |
| **Time-of-day / weekday** | When *your* edge actually shows up |
| **Emotion tags** | Link psychology to P&L leaks |
| **Style split** | Intraday vs swing vs positional |

## Features

- **Apple-like UI** — pure black / white, glass nav, generous space
- **Light & dark mode** toggle
- **Trade types** — Intraday · Swing · Positional
- **Rich trade log** — prices, stops, targets, fees, risk (1R), setup, emotion, tags, notes
- **Dashboard** — equity curve, style breakdown, R distribution, P&L calendar, streaks
- **Analytics** — setup / symbol / hour / weekday / emotion / direction breakdowns
- **Calendar heatmap** — daily P&L intensity + day list
- **Firebase Auth + Firestore** — email/Google login; trades sync per account
- **Local fallback** — IndexedDB when offline / no Firebase config
- **Export / import** JSON · migrate local → cloud · demo data

## Quick start

```bash
cd traders-lens
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Without Firebase config, the app runs **offline** (IndexedDB). With Firebase, sign in to sync trades across devices.

### Firebase (cloud sync)

See **[FIREBASE.md](./FIREBASE.md)** for full setup.

```bash
cp .env.example .env.local
# paste Firebase web config, enable Email + Google Auth, create Firestore, publish firestore.rules
```

Demo trades seed automatically in local mode the first time so charts aren’t empty.

## Stack

- **Next.js 16** (App Router) + React 19 + TypeScript
- **Tailwind CSS v4** design tokens
- **Dexie** (IndexedDB)
- **Recharts** visualizations
- **date-fns** · **lucide-react**

## License

Private — built for personal use.
