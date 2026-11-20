// Slows down password guessing on every login form.
//   - 10 wrong passwords for one email from one visitor within 15 minutes blocks that pair until the window ends;
//   - 50 wrong passwords for one email from ANY visitors within an hour blocks sign-in to that email for the rest of
//     the hour (a guessing attack spread over many addresses). "Forgot password" still works for the real owner.
// A successful login clears the visitor's own counter. Kept in this server's memory; with several API servers,
// add a shared limiter (e.g. Redis or the load balancer) as well.
import { clientKey } from "../../../shared/security/rateLimit.js";

const MAX_FAILURES = 10;
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES_PER_EMAIL = 50;
const EMAIL_WINDOW_MS = 60 * 60 * 1000;
const MAX_ENTRIES = 100_000;
const failures = new Map(); // "visitor|email" and "email:<email>" -> { count, first, windowMs }

const emailOf = (req) => String(req.body?.email ?? "").trim().toLowerCase().slice(0, 254);
const live = (entry) => entry && Date.now() - entry.first < entry.windowMs;

function fail(key, windowMs) {
  const current = failures.get(key);
  if (live(current)) current.count += 1;
  else { failures.delete(key); failures.set(key, { count: 1, first: Date.now(), windowMs }); }
}

/** Memory stays bounded by dropping finished windows, then the oldest entries — never everyone's lockout at once. */
function prune() {
  if (failures.size <= MAX_ENTRIES) return;
  for (const [key, entry] of failures) if (!live(entry)) failures.delete(key);
  for (const key of failures.keys()) { if (failures.size <= MAX_ENTRIES * 0.9) break; failures.delete(key); }
}

export function loginRateLimit(req, res, next) {
  const email = emailOf(req);
  const pairKey = `${clientKey(req)}|${email}`;
  const emailKey = `email:${email}`;
  const blocked = [[failures.get(pairKey), MAX_FAILURES], [failures.get(emailKey), MAX_FAILURES_PER_EMAIL]].find(([entry, max]) => live(entry) && entry.count >= max);
  if (blocked) {
    const [entry] = blocked;
    res.set("Retry-After", String(Math.ceil((entry.first + entry.windowMs - Date.now()) / 1000)));
    return res.status(429).json({ message: "Too many failed sign-in attempts. Please wait 15 minutes or reset your password." });
  }
  res.on("finish", () => {
    if (res.statusCode === 401) {
      fail(pairKey, WINDOW_MS);
      if (email) fail(emailKey, EMAIL_WINDOW_MS);
      prune();
    } else if (res.statusCode < 300) failures.delete(pairKey);
  });
  next();
}

/** Test helper. */
export const resetLoginRateLimit = () => failures.clear();
