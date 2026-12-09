import { tokenDossier } from "../lib/handlers.js";

export default async function handler(req, res) {
  try {
    const address = req.query.address || "";
    res.setHeader("Cache-Control", "s-maxage=30, stale-while-revalidate=60");
    res.status(200).json(await tokenDossier(address));
  } catch (e) {
    res.status(e.status || 502).json({ error: e.message });
  }
}
