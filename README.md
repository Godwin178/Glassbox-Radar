# Glassbox Radar

**See through any new Solana token before you touch it.**

Every day, thousands of new pools open on Solana — and most losses happen in the first hours of a token's life, before any dashboard has an opinion about it. Glassbox Radar is a live safety and discovery radar for the long tail: it streams the newest Solana pools as they appear, and its **Token X-Ray** turns any mint address into a plain-English risk dossier — mint/freeze authority status, GT Score, holder concentration, liquidity depth and pool age — ending in a transparent **Glassbox Score** where *every deduction shows its reason*. No black box: if the score says 55, you can read exactly why.

Built for the **Superteam Earn Long Tail hackathon (CoinGecko API × Superteam)**, track: **Analytics, Data & Media**. It extends the Glassbox project's mission — radical transparency for Solana — with a new feature built from scratch during the hackathon window (1–15 Dec 2026).

> Data by CoinGecko API

## Screenshots

**New Pool Radar streaming live Solana pools**

![New Pool Radar](docs/screenshots/1-radar.png)

**Token X-Ray of Wrapped SOL (Glassbox Score 80, reasons listed)**

![Token X-Ray of Wrapped SOL](docs/screenshots/2-xray-sol.png)

**Token X-Ray of a minutes-old token from the radar**

![Token X-Ray of a new token](docs/screenshots/3-xray-new-token.png)

## Setup

Zero dependencies. You need Node.js 18+.

```bash
git clone https://github.com/Godwin178/glassbox-radar.git
cd glassbox-radar
cp .env.example .env   # optional: paste your CoinGecko API key (see below)
node server.js
# open http://localhost:3000
```

**API key (optional but recommended).** Without a key, the app runs on CoinGecko's public onchain API (GeckoTerminal) and everything works. With an Analyst-plan key in `.env` (`COINGECKO_API_KEY=...`), it switches to the Pro API and the X-Ray gains the top-holders endpoint. The key is read only on the server and is never sent to the browser. **Never commit a real key** — `.env` is gitignored.

**Deploy to Vercel:** import the repo, no build settings needed (the `api/` functions and `public/` statics are picked up automatically). Add `COINGECKO_API_KEY` under Project Settings → Environment Variables if you have one.

## How CoinGecko API is used

CoinGecko data *is* the product — every number on screen comes from it:

| Feature | Endpoint(s) |
| --- | --- |
| New Pool Radar | `GET /onchain/networks/solana/new_pools` (public fallback: GeckoTerminal `/networks/solana/new_pools`) |
| Trending Pools | `GET /onchain/networks/solana/trending_pools` |
| Token X-Ray — identity & safety | `GET /onchain/networks/solana/tokens/{address}/info` (name, logo, **GT Score, mint & freeze authority, holder distribution**) |
| Token X-Ray — markets | `GET /onchain/networks/solana/tokens/{address}?include=top_pools` (price, FDV, volume, top pools & liquidity) |
| Token X-Ray — concentration (Analyst) | `GET /onchain/networks/solana/tokens/{address}/top_holders` |

Responses are cached server-side for 30s to respect rate limits. Every screen carries the **"Data by CoinGecko API"** attribution. The Glassbox Score is our own computation from these fields — it is labelled as ours in the UI and is not a CoinGecko metric.

## How Solana is used

- The radar is **Solana-only**: it monitors Solana onchain pool creation and trading activity in near-real time.
- The X-Ray inspects **Solana-specific** safety properties that decide whether a token can hurt you: SPL **mint authority** and **freeze authority**, Solana pool liquidity and Solana holder distribution.
- Users interact by mint address and click straight from a live Solana pool into its dossier — the workflow a Solana trader actually follows before signing anything.

## What it does not do

No trading, no wallet connection, no advice. It shows verifiable signals with their reasons so a human can decide — that's the Glassbox idea.

## Project layout

```
server.js          zero-dependency local server (dev + self-hosting)
api/               Vercel serverless functions (radar, token)
lib/coingecko.js   CoinGecko client — Pro API with key, public onchain API without
lib/score.js       the Glassbox Score, with a written reason per deduction
lib/handlers.js    radar + dossier assembly
public/            the UI (vanilla HTML/CSS/JS)
docs/              demo video script + screenshot shot list
```

## License

MIT
