const $ = (id) => document.getElementById(id);
const fmtUsd = (n) => (n === null || n === undefined ? "—" : "$" + (n >= 1000 ? Math.round(n).toLocaleString() : n.toPrecision(3)));
const fmtPct = (n) => (n === null || n === undefined ? "—" : `<span class="${n >= 0 ? "pos" : "neg"}">${n >= 0 ? "+" : ""}${n.toFixed(1)}%</span>`);
const age = (iso) => {
  if (!iso) return "—";
  const m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
  if (m < 60) return m + "m ago";
  if (m < 1440) return Math.floor(m / 60) + "h ago";
  return Math.floor(m / 1440) + "d ago";
};

function poolTable(rows, clickable) {
  if (!rows.length) return '<p class="hint">No pools returned.</p>';
  const body = rows.map((p) => `
    <tr class="${clickable && p.baseToken ? "clickable" : ""}" ${clickable && p.baseToken ? `data-mint="${p.baseToken.address}"` : ""}>
      <td>${p.baseToken ? p.baseToken.symbol : "?"} <span class="hint">${p.name || ""}</span></td>
      <td>${age(p.createdAt)}</td>
      <td class="num">${fmtUsd(p.priceUsd)}</td>
      <td class="num">${fmtUsd(p.liquidityUsd)}</td>
      <td class="num">${fmtUsd(p.volume24h)}</td>
      <td class="num">${fmtPct(p.change24h)}</td>
    </tr>`).join("");
  return `<table><thead><tr><th>Token / Pool</th><th>Age</th><th class="num">Price</th><th class="num">Liquidity</th><th class="num">Vol 24h</th><th class="num">24h</th></tr></thead><tbody>${body}</tbody></table>`;
}

async function loadRadar() {
  try {
    const r = await fetch("/api/radar");
    const d = await r.json();
    if (d.error) throw new Error(d.error);
    $("radar").innerHTML = poolTable(d.newPools, true);
    $("trending").innerHTML = poolTable(d.trendingPools, true);
    $("updated").textContent = "Updated " + new Date().toLocaleTimeString() + " · click any row to X-Ray that token · Data by CoinGecko API";
    document.querySelectorAll("tr.clickable").forEach((tr) =>
      tr.addEventListener("click", () => { $("mint").value = tr.dataset.mint; xray(tr.dataset.mint); window.scrollTo({ top: 0, behavior: "smooth" }); }));
  } catch (e) {
    $("radar").innerHTML = `<p class="error">Radar failed to load: ${e.message}</p>`;
  }
}

async function xray(address) {
  const box = $("dossier");
  box.innerHTML = '<p class="hint">Pulling live data from CoinGecko…</p>';
  try {
    const r = await fetch("/api/token?address=" + encodeURIComponent(address));
    const d = await r.json();
    if (d.error) throw new Error(d.error);
    const g = d.glassbox;
    const cls = g.score >= 75 ? "score-good" : g.score >= 50 ? "score-mid" : "score-bad";
    const authChip = (label, active) =>
      active === null || active === undefined
        ? `<span class="chip">${label}: unknown</span>`
        : active
          ? `<span class="chip bad">${label}: ACTIVE ⚠</span>`
          : `<span class="chip good">${label}: revoked ✓</span>`;
    box.innerHTML = `
      <div class="score-wrap">
        <div><div class="score-big ${cls}">${g.score}</div><div class="hint">Glassbox Score / 100</div></div>
        <div>
          <h3 style="margin:0">${d.name} (${d.symbol}) — ${g.verdict}</h3>
          <p style="margin:.4rem 0">${authChip("Mint authority", d.mintAuthority)} ${authChip("Freeze authority", d.freezeAuthority)}
          ${d.gtScore !== null ? `<span class="chip">GT Score: ${d.gtScore.toFixed(0)}</span>` : ""}</p>
        </div>
      </div>
      <div class="kv">
        <div><b>Price</b>${fmtUsd(d.priceUsd)}</div>
        <div><b>FDV</b>${fmtUsd(d.fdvUsd)}</div>
        <div><b>Volume 24h</b>${fmtUsd(d.volume24h)}</div>
        <div><b>Holders</b>${d.holders?.count ? d.holders.count.toLocaleString() : "—"}</div>
      </div>
      <h4>Why this score? (our computation, from CoinGecko data)</h4>
      <ul class="reasons">${g.reasons.map((x) => `<li>${x}</li>`).join("")}</ul>
      ${g.missing.length ? `<p class="hint">Not enough data for: ${g.missing.join(", ")}${d.mode === "public" ? " (holder distribution needs the Analyst plan key)" : ""}.</p>` : ""}
      ${d.topPools.length ? `<h4>Top pools</h4>${poolTable(d.topPools, false)}` : ""}`;
  } catch (e) {
    box.innerHTML = `<p class="error">X-Ray failed: ${e.message}</p>`;
  }
}

$("xray-form").addEventListener("submit", (ev) => { ev.preventDefault(); xray($("mint").value.trim()); });
loadRadar();
setInterval(loadRadar, 60000);
