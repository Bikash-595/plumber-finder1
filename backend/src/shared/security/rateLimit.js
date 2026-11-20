// Fixed-window rate limits kept in this server's memory. Two kinds of key:
//   - "account": the signed-in account (falls back to the visitor when nobody is signed in)
//   - "client":  the visitor
// Browsers reach the API through the websites' own /api proxy, so `req.ip` is often the proxy's address and the
// visitor's own address is the first entry of X-Forwarded-For. That header can be forged by someone calling the API
// directly, so it is only ever used to tell visitors behind one proxy apart — a second, wider cap on `req.ip`
// itself (max × `coarse`) holds no matter what the header says.
// With several API servers, also put a shared limiter (Redis, or the host's firewall / load balancer) in front.

const firstForwarded = (req) => String(req.headers["x-forwarded-for"] ?? "").split(",")[0].trim().slice(0, 64);

/** Identifies the visitor: the connecting address plus, behind a proxy, the address the proxy says it serves. */
export function clientKey(req) {
  const forwarded = firstForwarded(req);
  return forwarded && forwarded !== req.ip ? `${req.ip}|${forwarded}` : String(req.ip);
}

/** Abuse guards can be switched off for automated tests with RATE_LIMITS=off (read on each request). */
const guardsOff = () => process.env.RATE_LIMITS === "off";

function window(windowMs) {
  const hits = new Map();
  return (key, max) => {
    const now = Date.now();
    const entry = hits.get(key);
    if (!entry || now - entry.start > windowMs) { hits.delete(key); hits.set(key, { start: now, count: 1 }); }
    else entry.count += 1;
    // Keep memory bounded without ever forgetting a live counter wholesale (that would lift everyone's limits):
    // drop finished windows first, then only the oldest entries.
    if (hits.size > 20_000) {
      for (const [k, v] of hits) if (now - v.start > windowMs) hits.delete(k);
      for (const k of hits.keys()) { if (hits.size <= 15_000) break; hits.delete(k); }
    }
    const current = hits.get(key) ?? { start: now, count: 1 };
    return current.count > max ? Math.max(1, Math.ceil((current.start + windowMs - now) / 1000)) : 0;
  };
}

/**
 * rateLimit({ windowMs, max, message, by, guard, coarse })
 *   by:     "account" (default) or "client"
 *   guard:  true for anti-abuse limits that tests may switch off with RATE_LIMITS=off
 *   coarse: the wider per-connection cap is max × coarse (default 20); 0 turns it off
 */
export function rateLimit({ windowMs, max, message, by = "account", guard = false, coarse = 20 }) {
  const fine = window(windowMs);
  const wide = window(windowMs);
  const limitOf = typeof max === "function" ? max : () => max;
  return (req, res, next) => {
    if (guard && guardsOff()) return next();
    const limit = limitOf(req);
    if (!limit) return next();
    const key = by === "account" && req.auth?.sub ? `a:${req.auth.sub}` : `c:${clientKey(req)}`;
    const wait = fine(key, limit) || (coarse ? wide(String(req.ip), limit * coarse) : 0);
    if (wait) {
      res.set("Retry-After", String(wait));
      return res.status(429).json({ message: message ?? "Too many requests. Please slow down and try again shortly." });
    }
    next();
  };
}
