// POST   /api/feedback            { kind, message, email?, website (honeypot) } → { ok }
// GET    /api/feedback            (admin) → { items, supporters, downloads }
// PATCH  /api/feedback?id=…       (admin) { done } → { ok }
// DELETE /api/feedback?id=…       (admin) → { ok }
const crypto = require("crypto");
const { redis, visitorId, isAdmin, send, readBody } = require("./_lib");

const KINDS = ["idea", "bug", "love", "other", "pro"];
const PLANS = { trial: "Free trial (7 days)", "7d": "7-day pass", "30d": "30 days", lifetime: "Lifetime" };
const KEY = "feedback";        // a Redis list of JSON items, newest first
const MAX_ITEMS = 5000;
const PER_HOUR = 5;            // per visitor

module.exports = async (req, res) => {
  try {
    if (req.method === "POST") return await submit(req, res);
    if (!isAdmin(req)) return send(res, 401, { error: "wrong or missing admin key" });
    if (req.method === "GET") return await list(req, res);
    if (req.method === "PATCH" || req.method === "DELETE") return await change(req, res);
    res.setHeader("Allow", "GET, POST, PATCH, DELETE");
    send(res, 405, { error: "method not allowed" });
  } catch (e) {
    send(res, e.status || 500, { error: e.status === 503 ? "Feedback isn't switched on yet." : "Something went wrong. Please try again." });
  }
};

async function submit(req, res) {
  const b = await readBody(req);
  if (b.website) return send(res, 200, { ok: true }); // honeypot: bots fill every field
  const kind = KINDS.includes(b.kind) ? b.kind : "other";
  const message = String(b.message || "").trim().slice(0, 2000);
  const email = String(b.email || "").trim().slice(0, 200);
  const plan = PLANS[b.plan] ? b.plan : "";
  const name = String(b.name || "").trim().slice(0, 100);
  if (kind === "pro") {
    // Pro requests: the reply (with the key) goes to this email
    if (!plan) return send(res, 400, { error: "Please pick a pass." });
    if (!email) return send(res, 400, { error: "Please add your email so the key can reach you." });
  } else if (message.length < 3) return send(res, 400, { error: "Please write a little more." });
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return send(res, 400, { error: "That email doesn't look right." });

  const rl = `rl:feedback:${visitorId(req)}`;
  const [count] = await redis(["INCR", rl], ["EXPIRE", rl, 3600]);
  if (count > PER_HOUR) return send(res, 429, { error: "Thanks! That's plenty for now, try again in an hour." });

  const item = {
    id: crypto.randomBytes(8).toString("hex"),
    at: new Date().toISOString(),
    kind, message, email,
    ...(kind === "pro" ? { plan, planName: PLANS[plan], name } : {}),
    country: String(req.headers["x-vercel-ip-country"] || ""),
    done: false,
  };
  await redis(["LPUSH", KEY, JSON.stringify(item)], ["LTRIM", KEY, 0, MAX_ITEMS - 1]);
  send(res, 200, { ok: true });
}

async function list(req, res) {
  const [raw, supporters] = await redis(["LRANGE", KEY, 0, 999], ["SCARD", "supporters"]);
  const items = (raw || []).map((s) => { try { return JSON.parse(s); } catch { return null; } }).filter(Boolean);
  send(res, 200, { items, supporters });
}

async function change(req, res) {
  const id = String(req.query?.id || "");
  const [raw] = await redis(["LRANGE", KEY, 0, MAX_ITEMS - 1]);
  const value = (raw || []).find((s) => { try { return JSON.parse(s).id === id; } catch { return false; } });
  if (!value) return send(res, 404, { error: "not found" });
  if (req.method === "DELETE") {
    await redis(["LREM", KEY, 1, value]);
  } else {
    const b = await readBody(req);
    const item = { ...JSON.parse(value), done: Boolean(b.done) };
    // LSET needs the index; find it again right before writing
    const idx = raw.indexOf(value);
    await redis(["LSET", KEY, idx, JSON.stringify(item)]);
  }
  send(res, 200, { ok: true });
}
