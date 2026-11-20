import type { NextConfig } from "next";
import { normalizeApiBase } from "./app/components/utils/apiBase";

// The backend API (same variable and rule as the browser code: "/api" is added when the address lacks it).
const apiBase = normalizeApiBase(process.env.NEXT_PUBLIC_BACKEND_URL || process.env.NEXT_PUBLIC_API_URL);

// Content-Security-Policy: the browser only loads scripts, frames and connections from the places listed here, so
// injected markup can't pull in an outside script, post a form to another site, or put the site inside someone
// else's page. Pictures may come from any https address (provider logos, galleries, Cloudinary).
// Adding a new outside service (analytics, chat, a map provider)? Add its address to the matching line.
const dev = process.env.NODE_ENV !== "production";
const apiOrigin = (() => { try { return new URL(apiBase).origin; } catch { return ""; } })();
const contentSecurityPolicy = [
  "default-src 'self'",
  // Next.js needs inline scripts for hydration; Google and Apple sign-in load their own script.
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""} https://accounts.google.com https://appleid.cdn-apple.com`,
  "style-src 'self' 'unsafe-inline' https://accounts.google.com",
  "img-src 'self' data: blob: https:",
  "media-src 'self' data: blob: https:",
  "font-src 'self' data:",
  `connect-src 'self' ${apiOrigin} https://api.cloudinary.com https://accounts.google.com https://appleid.apple.com${dev ? " ws: http://localhost:*" : ""}`,
  "frame-src 'self' https://www.youtube-nocookie.com https://www.youtube.com https://www.google.com https://maps.google.com https://www.openstreetmap.org https://drive.google.com https://accounts.google.com https://appleid.apple.com",
  "frame-ancestors 'self'",
  "base-uri 'self'",
  "form-action 'self' https://appleid.apple.com",
  "object-src 'none'",
  ...(dev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

/** @type {import('next').NextConfig} */
const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: contentSecurityPolicy },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" }, // popups: Google / Apple sign-in
        // Browsers remember to use https only (ignored on http://localhost).
        ...(dev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }]),
      ],
    }];
  },
  // Uploaded pictures are served by the backend at /api/media/... and linked from public pages as /media/...
  // (same address as the site, so <Image> optimizes and caches them like local files).
  async rewrites() {
    return [
      // The browser calls the backend through this same-origin path, so the HttpOnly session cookie is first-party
      // to this site and the token is never exposed to page JavaScript. (`apiBase` already ends in /api.)
      { source: "/api/:path*", destination: `${apiBase}/:path*` },
      { source: "/media/:path*", destination: `${apiBase}/media/:path*` },
      // Top 10 / Top 50 directory pages: /top-10-plumbers/texas, /top-50-drain-cleaning-companies/california/los-angeles
      // (rendered by app/(public)/rankings/...; the noun is checked by the backend, unknown ones are 404).
      // The noun needs its own pattern: after an escaped "-" the default one stops at the next hyphen.
      // USA-wide pages: /top-10-plumbers-usa, /top-50-drain-cleaning-companies-usa
      { source: "/top\\-:limit(10|50)\\-:noun([a-z][a-z\\-]*)\\-usa", destination: "/rankings/:limit/:noun/usa" },
      { source: "/top\\-:limit(10|50)\\-:noun([a-z][a-z\\-]*)/:state", destination: "/rankings/:limit/:noun/:state" },
      { source: "/top\\-:limit(10|50)\\-:noun([a-z][a-z\\-]*)/:state/:city", destination: "/rankings/:limit/:noun/:state/:city" },
    ];
  },
  // One address per page: /top-10-plumbers/usa is the USA page's other spelling.
  async redirects() {
    return [{ source: "/top\\-:limit(10|50)\\-:noun([a-z][a-z\\-]*)/usa", destination: "/top-:limit-:noun-usa", permanent: true }];
  },
  experimental: {
    cpus: 2,
    staticGenerationMaxConcurrency: 2,
    staticGenerationMinPagesPerWorker: 1,
  },
  images: {
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    qualities: [60, 75],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "randomuser.me",
        pathname: "/api/portraits/**",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "logo.clearbit.com",
      },
      {
        protocol: "https",
        hostname: "api.dicebear.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "upload.wikimedia.org",
      },
      {
        // Google account profile photos (Sign in with Google).
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
      { protocol: "https", hostname: "randomuser.me" },
    ],
  },
};

export default nextConfig;
