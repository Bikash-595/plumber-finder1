// The backend's API address, from NEXT_PUBLIC_BACKEND_URL (or NEXT_PUBLIC_API_URL). Hosting dashboards are often
// given the bare service address ("https://plumber-api.onrender.com") and sometimes the API path
// ("…/api/"), so both are accepted: quotes, spaces and trailing slashes are dropped and "/api" is added when
// missing. NEXT_PUBLIC_ values are written into the build, so a change on Vercel needs a redeploy.

const LOCAL_API = "http://localhost:3300/api";

/** "https://x.onrender.com" | "https://x.onrender.com/api/" → "https://x.onrender.com/api". */
export function normalizeApiBase(raw: string | undefined) {
  const value = String(raw ?? "").trim().replace(/^["']|["']$/g, "").replace(/\/+$/, "");
  if (!value) return LOCAL_API;
  return /\/api$/i.test(value) ? value : `${value}/api`;
}

// The absolute backend address — used by server-side code (sitemaps, server-rendered pages) that has no origin to
// make a relative request against, and for the Next.js proxy's destination in next.config.ts.
export const SERVER_API_BASE = normalizeApiBase(process.env.NEXT_PUBLIC_BACKEND_URL || process.env.NEXT_PUBLIC_API_URL);

// Browser code calls the API on the site's OWN origin ("/api"), which next.config.ts proxies to the backend. Being
// same-origin, the browser sends the HttpOnly session cookie automatically and never exposes the token to JS.
// (During server rendering there is no origin, so fall back to the absolute address.)
export const API_BASE_URL = typeof window === "undefined" ? SERVER_API_BASE : "/api";
