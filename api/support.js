// GET  /api/support → { supporters }
// POST /api/support → { supporters, added }   one support per visitor (counted by a one-way IP hash)
const { redis, visitorId, send } = require("./_lib");

module.exports = async (req, res) => {
  try {
    if (req.method === "POST") {
      const [added, supporters] = await redis(["SADD", "supporters", visitorId(req)], ["SCARD", "supporters"]);
      return send(res, 200, { supporters, added: added === 1 });
    }
    if (req.method === "GET") {
      const [supporters] = await redis(["SCARD", "supporters"]);
      return send(res, 200, { supporters }, "public, s-maxage=30");
    }
    res.setHeader("Allow", "GET, POST");
    send(res, 405, { error: "method not allowed" });
  } catch (e) {
    send(res, e.status || 500, { error: e.status === 503 ? "not set up yet" : "something went wrong" });
  }
};
