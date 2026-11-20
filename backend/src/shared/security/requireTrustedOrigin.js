import { allowedOrigins, originMatcher } from "../../config/urls.js";

// Cross-site request forgery guard. A browser attaches an Origin header to every cross-site request that can change
// something (POST, PUT, PATCH, DELETE). If that origin is not one of our own sites, the request is refused before it
// reaches any controller — so even where a browser would still send the session cookie (an older browser, or a
// sibling subdomain that SameSite treats as "same site"), another website cannot act as the signed-in person.
//
// Allowed:
//   - no Origin at all: servers, Stripe's webhook, command-line tools — not a browser acting for someone;
//   - an Origin on our list (FRONTEND_URL, ADMIN_URL, CORS_ORIGIN);
//   - `Sec-Fetch-Site: same-origin`: the browser itself states the page and the address it called are the same
//     site — which is how our pages call their own /api proxy. Page scripts cannot set or change this header, and
//     another website's proxy would never receive our visitor's cookie, so this is safe even for a site address
//     that was left off the list.
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
const isAllowedOrigin = originMatcher();
const warned = new Set();

export function requireTrustedOrigin(req, res, next) {
  const origin = req.headers.origin;
  if (SAFE_METHODS.has(req.method) || origin === undefined || req.headers["sec-fetch-site"] === "same-origin" || isAllowedOrigin(origin)) return next();
  if (!warned.has(origin) && warned.size < 50) {
    warned.add(origin);
    console.warn(`Refused a ${req.method} from ${origin}. Allowed: ${allowedOrigins().join(", ")} — if this is one of your sites, add it to FRONTEND_URL, ADMIN_URL or CORS_ORIGIN.`);
  }
  res.status(403).json({ message: "This request came from a website that isn't allowed to use this API." });
}
