// Zero-dependency local server: `node server.js` then open http://localhost:3000
// On Vercel the same handlers run as serverless functions from /api instead.
import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { radar, tokenDossier } from "./lib/handlers.js";

const root = join(fileURLToPath(new URL(".", import.meta.url)), "public");
const MIME = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".png": "image/png", ".svg": "image/svg+xml" };

function json(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  try {
    if (url.pathname === "/api/radar") return json(res, 200, await radar());
    if (url.pathname === "/api/token") return json(res, 200, await tokenDossier(url.searchParams.get("address") || ""));
    const path = normalize(join(root, url.pathname === "/" ? "index.html" : url.pathname));
    if (!path.startsWith(root)) return json(res, 403, { error: "forbidden" });
    const file = await readFile(path);
    res.writeHead(200, { "Content-Type": MIME[extname(path)] || "application/octet-stream" });
    res.end(file);
  } catch (e) {
    json(res, e.status || (e.code === "ENOENT" ? 404 : 502), { error: e.message || "not found" });
  }
});

const port = process.env.PORT || 3000;
server.listen(port, () => console.log(`Glassbox Radar running at http://localhost:${port}`));
