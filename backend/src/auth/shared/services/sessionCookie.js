import jwt from "jsonwebtoken";

// The access token is sent to the browser as an HttpOnly cookie so page JavaScript can never read it (an XSS can't
// steal the session). The browser reaches the API through the site's own origin (a Next.js proxy), so this cookie
// is first-party and sent automatically; the backend reads it back in requireAuth. The token is still returned in
// the JSON body too, for the automated tests and any non-browser client that sends it as a Bearer header.

export const SESSION_COOKIE = "pf_session";
const DEFAULT_MAX_AGE_MS = 7 * 24 * 3600 * 1000;

function maxAgeMs(token) {
  const decoded = jwt.decode(token);
  if (!decoded?.exp) return DEFAULT_MAX_AGE_MS;
  return Math.max(0, decoded.exp * 1000 - Date.now());
}

/**
 * Whether to mark the cookie Secure. A Secure cookie is only stored/sent over HTTPS, so marking it Secure on a
 * plain-http dev server (http://localhost) would make the browser drop it — and the user would appear logged out
 * on the next request. So follow the ACTUAL connection: HTTPS in production (behind Render's proxy, `req.secure`
 * reflects X-Forwarded-Proto because trust-proxy is on) → Secure; plain http in local dev → not Secure.
 */
const isSecure = (res) => Boolean(res?.req?.secure);

/** Sets the session cookie: HttpOnly, SameSite=Lax, Secure only over HTTPS, lifetime matching the token. */
export function setSessionCookie(res, token) {
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isSecure(res),
    sameSite: "lax", // sent on same-site requests and top-level navigations, not on cross-site POSTs (CSRF defence)
    path: "/",
    maxAge: maxAgeMs(token),
  });
}

/** Clears the session cookie (sign out). Same attributes, so the browser matches and removes it. */
export function clearSessionCookie(res) {
  res.clearCookie(SESSION_COOKIE, { httpOnly: true, secure: isSecure(res), sameSite: "lax", path: "/" });
}

/** The token from the session cookie, read straight from the Cookie header (no cookie-parser dependency). */
export function readSessionCookie(req) {
  const header = req.headers?.cookie;
  if (!header) return null;
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    if (part.slice(0, eq).trim() === SESSION_COOKIE) return decodeURIComponent(part.slice(eq + 1).trim());
  }
  return null;
}
