// CoinGecko API client.
//
// Two modes, same JSON:API response shapes:
//  - Analyst/Pro mode: COINGECKO_API_KEY set -> https://pro-api.coingecko.com/api/v3/onchain/...
//    (header x-cg-pro-api-key). Unlocks top_holders / top_traders.
//  - Keyless mode: falls back to CoinGecko's public onchain API
//    (GeckoTerminal, https://api.geckoterminal.com/api/v2) so the app and the
//    judges can run it with zero setup. Core endpoints behave identically.
//
// The key is only ever read on the server. It is never sent to the browser.

const PRO_BASE = "https://pro-api.coingecko.com/api/v3";
const PUBLIC_BASE = "https://api.geckoterminal.com/api/v2";

const apiKey = process.env.COINGECKO_API_KEY || "";
export const mode = apiKey ? "pro" : "public";

// Tiny in-memory cache so a busy demo doesn't burn the rate limit.
const cache = new Map();
const TTL_MS = 30_000;

async function onchain(path) {
  const now = Date.now();
  const hit = cache.get(path);
  if (hit && now - hit.at < TTL_MS) return hit.body;

  const url = apiKey ? `${PRO_BASE}/onchain${path}` : `${PUBLIC_BASE}${path}`;
  const headers = { Accept: "application/json" };
  if (apiKey) headers["x-cg-pro-api-key"] = apiKey;

  const res = await fetch(url, { headers });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`CoinGecko API ${res.status} on ${path}: ${text.slice(0, 200)}`);
  }
  const body = await res.json();
  cache.set(path, { at: now, body });
  return body;
}

export function getNewPools() {
  return onchain("/networks/solana/new_pools?include=base_token,quote_token&page=1");
}

export function getTrendingPools() {
  return onchain("/networks/solana/trending_pools?include=base_token,quote_token&duration=24h");
}

export function getTokenInfo(address) {
  return onchain(`/networks/solana/tokens/${address}/info`);
}

export function getTokenData(address) {
  return onchain(`/networks/solana/tokens/${address}?include=top_pools`);
}

// Analyst plan and above. Returns null (not an error) when unavailable so the
// dossier simply shows one less section in keyless mode.
export async function getTopHolders(address) {
  if (!apiKey) return null;
  try {
    return await onchain(`/networks/solana/tokens/${address}/top_holders`);
  } catch {
    return null;
  }
}

// Index an `included` JSON:API array by `${type}:${id}` for quick lookups.
export function indexIncluded(body) {
  const map = new Map();
  for (const item of body?.included || []) map.set(`${item.type}:${item.id}`, item);
  return map;
}
