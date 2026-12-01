// Shared helpers for the API functions (files starting with "_" are not routes on Vercel).
const crypto = require("crypto");

// Upstash Redis over REST. Vercel's Upstash integration sets KV_REST_API_URL / KV_REST_API_TOKEN
// (older setups use UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN).
const REDIS_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const hasRedis = () => Boolean(REDIS_URL && REDIS_TOKEN);

/** Runs Redis commands in one round trip: redis(["INCR", "k"], ["GET", "x"]) → [1, "..."] */
async function redis(...commands) {
  if (!hasRedis()) throw Object.assign(new Error("storage not configured"), { status: 503 });
  const r = await fetch(`${REDIS_URL}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${REDIS_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(commands),
  });
  if (!r.ok) throw Object.assign(new Error(`redis ${r.status}`), { status: 502 });
  const out = await r.json();
  return out.map((x) => {
    if (x.error) throw Object.assign(new Error(x.error), { status: 502 });
    return x.result;
  });
}

/** A one-way hash of the visitor's IP, so we can count people without storing addresses. */
function visitorId(req) {
  const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "").split(",")[0].trim();
  const salt = process.env.ADMIN_KEY || REDIS_TOKEN || "sinotch";
  return crypto.createHash("sha256").update(`${salt}|${ip}`).digest("hex").slice(0, 32);
}

/** True when the request carries the admin key (Authorization: Bearer <ADMIN_KEY>). */
function isAdmin(req) {
  const key = process.env.ADMIN_KEY;
  if (!key) return false;
  const got = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  const a = crypto.createHash("sha256").update(got).digest();
  const b = crypto.createHash("sha256").update(key).digest();
  return crypto.timingSafeEqual(a, b);
}

/** Total downloads of every release asset on the public repo. */
async function githubDownloads() {
  const headers = { Accept: "application/vnd.github+json", "User-Agent": "sinotch-site" };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  let total = 0;
  for (let page = 1; page <= 10; page++) {
    const r = await fetch(`https://api.github.com/repos/SinuraWahalathanthri/SiNotch-download/releases?per_page=100&page=${page}`, { headers });
    if (!r.ok) throw new Error(`github ${r.status}`);
    const releases = await r.json();
    for (const rel of releases) for (const a of rel.assets || []) total += a.download_count || 0;
    if (releases.length < 100) break;
  }
  return total;
}

function send(res, status, body, cache = "no-store") {
  res.setHeader("Cache-Control", cache);
  res.status(status).json(body);
}

async function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") { try { return JSON.parse(req.body); } catch { return {}; } }
  return {};
}

module.exports = { redis, hasRedis, visitorId, isAdmin, githubDownloads, send, readBody };
