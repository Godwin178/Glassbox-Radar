import { radar } from "../lib/handlers.js";

export default async function handler(req, res) {
  try {
    res.setHeader("Cache-Control", "s-maxage=30, stale-while-revalidate=60");
    res.status(200).json(await radar());
  } catch (e) {
    res.status(502).json({ error: e.message });
  }
}
