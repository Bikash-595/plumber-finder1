// Addresses the admin panel needs, from its build-time environment (Vercel: Project → Settings → Environment
// Variables, then redeploy — NEXT_PUBLIC_ values are written into the build).
//   NEXT_PUBLIC_BACKEND_URL   the API, with or without "/api" ("https://plumber-api.onrender.com")
//   NEXT_PUBLIC_FRONTEND_URL  the public site, for "open page" links (NEXT_PUBLIC_SITE_URL is accepted too)

const clean = (raw: string | undefined) => String(raw ?? "").trim().replace(/^["']|["']$/g, "").replace(/\/+$/, "");

/** "https://x.onrender.com" | "https://x.onrender.com/api/" → "https://x.onrender.com/api". */
export function normalizeApiBase(raw: string | undefined) {
  const value = clean(raw);
  if (!value) return "http://localhost:3300/api";
  return /\/api$/i.test(value) ? value : `${value}/api`;
}

// The absolute backend address — for the Next.js proxy destination (next.config.ts) and any server-side use.
export const SERVER_API_BASE = normalizeApiBase(process.env.NEXT_PUBLIC_BACKEND_URL || process.env.NEXT_PUBLIC_API_URL);

// Admin API calls go to this app's OWN origin ("/api"), proxied to the backend by next.config.ts. Same-origin means
// the HttpOnly admin session cookie is sent automatically and the token is never readable by page JavaScript.
export const API_BASE_URL = typeof window === "undefined" ? SERVER_API_BASE : "/api";

export const FRONTEND_URL = clean(process.env.NEXT_PUBLIC_FRONTEND_URL || process.env.NEXT_PUBLIC_SITE_URL) || "http://localhost:3000";
