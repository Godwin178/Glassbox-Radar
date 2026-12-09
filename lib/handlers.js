import {
  getNewPools, getTrendingPools, getTokenInfo, getTokenData, getTopHolders,
  indexIncluded, mode,
} from "./coingecko.js";
import { glassboxScore } from "./score.js";

function poolRow(pool, included) {
  const a = pool.attributes;
  const baseRef = pool.relationships?.base_token?.data;
  const base = baseRef ? included.get(`token:${baseRef.id}`) : null;
  return {
    poolAddress: a.address,
    name: a.name,
    createdAt: a.pool_created_at,
    priceUsd: a.base_token_price_usd ? parseFloat(a.base_token_price_usd) : null,
    fdvUsd: a.fdv_usd ? parseFloat(a.fdv_usd) : null,
    liquidityUsd: a.reserve_in_usd ? parseFloat(a.reserve_in_usd) : null,
    volume24h: a.volume_usd?.h24 ? parseFloat(a.volume_usd.h24) : null,
    change24h: a.price_change_percentage?.h24 ? parseFloat(a.price_change_percentage.h24) : null,
    txns24h: a.transactions?.h24 ? a.transactions.h24.buys + a.transactions.h24.sells : null,
    baseToken: base
      ? { address: base.attributes.address, symbol: base.attributes.symbol, name: base.attributes.name, imageUrl: base.attributes.image_url }
      : null,
  };
}

export async function radar() {
  const [fresh, trending] = await Promise.all([getNewPools(), getTrendingPools()]);
  return {
    mode,
    attribution: "Data by CoinGecko API",
    newPools: (fresh.data || []).slice(0, 20).map((p) => poolRow(p, indexIncluded(fresh))),
    trendingPools: (trending.data || []).slice(0, 10).map((p) => poolRow(p, indexIncluded(trending))),
  };
}

const MINT_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export async function tokenDossier(address) {
  if (!MINT_RE.test(address || "")) {
    const err = new Error("That doesn't look like a Solana mint address.");
    err.status = 400;
    throw err;
  }
  const [infoBody, tokenBody, holders] = await Promise.all([
    getTokenInfo(address),
    getTokenData(address),
    getTopHolders(address),
  ]);

  const info = infoBody?.data || null;
  const token = tokenBody?.data || null;
  const included = indexIncluded(tokenBody);
  const topPoolRefs = token?.relationships?.top_pools?.data || [];
  const topPools = topPoolRefs
    .map((r) => included.get(`pool:${r.id}`))
    .filter(Boolean)
    .map((p) => poolRow(p, included));

  const a = info?.attributes || {};
  const t = token?.attributes || {};
  // The public API reports authorities as "yes"/"no" strings; the Pro API uses
  // address-or-null. Normalize both to address-or-null.
  const normAuth = (v) => (v == null || v === "no" || v === false ? null : v);
  if (a.mint_authority !== undefined) a.mint_authority = normAuth(a.mint_authority);
  if (a.freeze_authority !== undefined) a.freeze_authority = normAuth(a.freeze_authority);

  const score = glassboxScore({ info, token, holders, topPool: topPools[0] || null });

  return {
    mode,
    attribution: "Data by CoinGecko API",
    address,
    name: t.name || a.name || "Unknown token",
    symbol: t.symbol || a.symbol || "?",
    imageUrl: a.image_url || t.image_url || null,
    priceUsd: t.price_usd ? parseFloat(t.price_usd) : null,
    fdvUsd: t.fdv_usd ? parseFloat(t.fdv_usd) : null,
    marketCapUsd: t.market_cap_usd ? parseFloat(t.market_cap_usd) : null,
    volume24h: t.volume_usd?.h24 ? parseFloat(t.volume_usd.h24) : null,
    gtScore: typeof a.gt_score === "number" ? a.gt_score : null,
    mintAuthority: a.mint_authority ?? null,
    freezeAuthority: a.freeze_authority ?? null,
    holders: a.holders ?? null,
    topPools,
    glassbox: score,
  };
}
