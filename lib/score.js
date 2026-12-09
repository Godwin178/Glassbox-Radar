// The Glassbox Score is OUR OWN computation from CoinGecko API fields.
// It is not a CoinGecko metric. Every deduction comes with a plain-English
// reason so a user can see exactly why a token scored the way it did —
// that transparency is the whole point of Glassbox.

export function glassboxScore({ info, token, holders, topPool }) {
  let score = 100;
  const reasons = [];
  const missing = [];

  const a = info?.attributes || {};
  const t = token?.attributes || {};

  // --- Control: can someone still mint or freeze? ---
  if (a.mint_authority) {
    score -= 25;
    reasons.push("Mint authority is still active — new supply can be created at any time (−25).");
  } else if (a.mint_authority === null) {
    reasons.push("Mint authority revoked — supply cannot be inflated. (+0)");
  } else missing.push("mint authority");

  if (a.freeze_authority) {
    score -= 20;
    reasons.push("Freeze authority is still active — your tokens could be frozen in your wallet (−20).");
  } else if (a.freeze_authority === null) {
    reasons.push("Freeze authority revoked — nobody can freeze your balance. (+0)");
  } else missing.push("freeze authority");

  // --- CoinGecko's own GT Score, used as one input among several ---
  const gt = typeof a.gt_score === "number" ? a.gt_score : null;
  if (gt === null) {
    score -= 5;
    missing.push("GT Score");
    reasons.push("No GT Score available yet — too little data to lean on (−5).");
  } else if (gt < 50) {
    const cut = Math.round((50 - gt) / 2);
    score -= cut;
    reasons.push(`GT Score is ${gt.toFixed(0)}/100, below the 50 midpoint (−${cut}).`);
  } else {
    reasons.push(`GT Score is ${gt.toFixed(0)}/100, above the 50 midpoint. (+0)`);
  }

  // --- Holder concentration ---
  // Prefer the top_holders endpoint (Analyst plan); token info's holder
  // distribution gives the same top-10 share in keyless mode.
  let top10 = null;
  if (holders?.data?.length) {
    top10 = holders.data
      .slice(0, 10)
      .reduce((sum, h) => sum + (parseFloat(h.attributes?.percentage) || 0), 0);
  } else if (a.holders?.distribution_percentage?.top_10) {
    top10 = parseFloat(a.holders.distribution_percentage.top_10);
  }
  if (top10 !== null && !Number.isNaN(top10)) {
    if (top10 > 50) {
      score -= 20;
      reasons.push(`Top 10 holders control ${top10.toFixed(1)}% of supply — a few wallets can move the price (−20).`);
    } else if (top10 > 30) {
      score -= 10;
      reasons.push(`Top 10 holders control ${top10.toFixed(1)}% of supply — moderately concentrated (−10).`);
    } else {
      reasons.push(`Top 10 holders control ${top10.toFixed(1)}% of supply — reasonably distributed. (+0)`);
    }
  } else {
    missing.push("holder distribution");
  }

  // --- Liquidity depth in the biggest pool ---
  const liq = parseFloat(topPool?.attributes?.reserve_in_usd) || parseFloat(t.total_reserve_in_usd) || 0;
  if (liq > 0 && liq < 10_000) {
    score -= 15;
    reasons.push(`Deepest pool holds only $${Math.round(liq).toLocaleString()} — easy to pump, hard to exit (−15).`);
  } else if (liq > 0 && liq < 50_000) {
    score -= 7;
    reasons.push(`Deepest pool holds $${Math.round(liq).toLocaleString()} — thin liquidity (−7).`);
  } else if (liq >= 50_000) {
    reasons.push(`Deepest pool holds $${Math.round(liq).toLocaleString()} in liquidity. (+0)`);
  } else missing.push("pool liquidity");

  // --- Age of the biggest pool: brand-new is where the risk lives ---
  const created = topPool?.attributes?.pool_created_at ? Date.parse(topPool.attributes.pool_created_at) : NaN;
  if (!Number.isNaN(created)) {
    const ageH = (Date.now() - created) / 3_600_000;
    if (ageH < 1) {
      score -= 10;
      reasons.push("Biggest pool is under 1 hour old — the highest-risk window for a new token (−10).");
    } else if (ageH < 24) {
      score -= 5;
      reasons.push("Biggest pool is under 24 hours old — still very new (−5).");
    } else {
      reasons.push(`Biggest pool is ${Math.floor(ageH / 24)} day(s) old. (+0)`);
    }
  }

  score = Math.max(0, Math.min(100, Math.round(score)));
  const verdict = score >= 75 ? "Lower-risk signals" : score >= 50 ? "Mixed signals" : "High-risk signals";
  return { score, verdict, reasons, missing };
}
