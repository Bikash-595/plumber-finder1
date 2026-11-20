// Strips MongoDB query-operator keys from everything a client sends, so untyped input can't turn a database
// filter into an operator query (NoSQL injection). A legitimate client never sends a field named like an
// operator, so removing these keys is safe and app-wide:
//   { "email": { "$gt": "" } }        → the "$gt" key is dropped, leaving an empty object (matches nothing)
//   ?q[$ne]=x  → { q: { $ne: "x" } }  → the "$ne" key is dropped
//   { "a.b": 1 }                      → dropped (dotted keys can reach into nested/other fields)
// Operator queries the server builds itself (e.g. { createdAt: { $gte: since } }) are written in code, never in
// req.body/query/params, so they are untouched. Values are left exactly as they are — only dangerous keys go.

// Query operators ($…, dotted paths) plus the prototype-pollution keys that a deep merge/hydrate can walk into.
const PROTO_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const BAD_KEY = (key) => key.startsWith("$") || key.includes(".") || PROTO_KEYS.has(key);

/** Recursively deletes operator/dotted keys from a plain object or array, in place. Returns how many it removed. */
function scrub(value, depth = 0) {
  if (!value || typeof value !== "object" || depth > 20) return 0;
  let removed = 0;
  if (Array.isArray(value)) {
    for (const item of value) removed += scrub(item, depth + 1);
    return removed;
  }
  for (const key of Object.keys(value)) {
    if (BAD_KEY(key)) { delete value[key]; removed += 1; continue; }
    removed += scrub(value[key], depth + 1);
  }
  return removed;
}

/**
 * Express middleware. Scrubs req.body and req.params (plain objects) and the nested contents of req.query. In
 * Express 5 req.query is a lazy getter that can't be reassigned, so its nested objects are scrubbed in place and
 * any operator key sitting at the top level is blanked to a harmless empty string.
 */
export function sanitizeRequest(req, _res, next) {
  if (req.body && typeof req.body === "object") scrub(req.body);
  if (req.params && typeof req.params === "object") scrub(req.params);
  const query = req.query;
  if (query && typeof query === "object") {
    for (const key of Object.keys(query)) {
      if (BAD_KEY(key)) { try { query[key] = ""; } catch { /* read-only getter: nested scrub below still applies */ } continue; }
      scrub(query[key]);
    }
  }
  next();
}
