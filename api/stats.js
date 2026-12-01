// GET /api/stats → { downloads, supporters }
// Cached at Vercel's edge for 10 minutes so GitHub's rate limit is never a problem.
const { redis, hasRedis, githubDownloads, send } = require("./_lib");

module.exports = async (req, res) => {
  let downloads = null, supporters = null;
  try {
    downloads = await githubDownloads();
    if (hasRedis()) redis(["SET", "stats:downloads", String(downloads)]).catch(() => {});
  } catch {
    // GitHub unreachable: fall back to the last count we saw
    if (hasRedis()) { try { const [last] = await redis(["GET", "stats:downloads"]); downloads = last ? +last : null; } catch {} }
  }
  if (hasRedis()) { try { [supporters] = await redis(["SCARD", "supporters"]); } catch {} }
  send(res, 200, { downloads, supporters }, "public, s-maxage=600, stale-while-revalidate=86400");
};
