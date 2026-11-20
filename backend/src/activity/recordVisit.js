import crypto from "node:crypto";
import { User } from "../auth/user/models/User.js";
import { Company } from "../auth/company/models/Company.js";
import { Freelancer } from "../auth/freelancer/models/Freelancer.js";
import { CompanyListing } from "../company/listing/models/CompanyListing.js";
import { FreelancerListing } from "../freelancer/listing/models/FreelancerListing.js";
import { MAX_TIMESTAMPS, ProfileVisit } from "./ProfileVisit.js";
import { parseUserAgent, referrerSource } from "./userAgent.js";
import { allowedOrigins } from "../config/urls.js";

// The site's own hostnames — a referrer from one of these counts as "Direct", not an external source.
const siteHosts = () => allowedOrigins().map((o) => { try { return new URL(o).hostname.replace(/^www\./, ""); } catch { return ""; } }).filter(Boolean);
const clean = (value, max) => String(value ?? "").trim().slice(0, max);

// Fills in who a visitor is and records the visit for the "Profile Visitors" dashboard list. Never throws:
// tracking must not break the page.

const join = (...parts) => parts.map((p) => (p ?? "").toString().trim()).filter(Boolean).join(", ");
const privateIp = (ip) => !ip || /^(::1|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|::ffff:(127|10|192\.168)\.)/.test(ip) || ip === "::";

// Best-effort city/country for an anonymous visitor's IP (cached). Off by default; set IP_GEOLOCATION=on and the
// server can reach ip-api.com. Private/local IPs and failures just leave the location blank.
const geoCache = new Map();
async function geolocate(ip) {
  if (process.env.IP_GEOLOCATION !== "on" || privateIp(ip)) return "";
  if (geoCache.has(ip)) return geoCache.get(ip);
  let location = "";
  try {
    const res = await fetch(`http://ip-api.com/json/${encodeURIComponent(ip)}?fields=status,city,regionName,country`, { signal: AbortSignal.timeout(2500) });
    const data = res.ok ? await res.json() : null;
    if (data?.status === "success") location = join(data.city, data.regionName || data.country);
  } catch { /* offline or rate-limited: no location */ }
  geoCache.set(ip, location);
  if (geoCache.size > 10_000) geoCache.clear();
  return location;
}

/** The registered visitor's details (name, email, phone, location), or null for a guest / unknown account. */
async function registeredVisitor(actorType, actorId) {
  if (actorType === "user") {
    const u = await User.findById(actorId).select("name email phone city state").lean().catch(() => null);
    return u && { visitorType: "user", visitorAccount: u._id, name: u.name, email: u.email, phone: u.phone || "", location: join(u.city, u.state) };
  }
  if (actorType === "company") {
    const [c, listing] = await Promise.all([
      Company.findById(actorId).select("companyName email").lean().catch(() => null),
      CompanyListing.findOne({ company: actorId }).select("phone city state location").lean().catch(() => null),
    ]);
    return c && { visitorType: "company", visitorAccount: c._id, name: c.companyName, email: c.email, phone: listing?.phone || "", location: listing ? join(listing.city, listing.state) || listing.location : "" };
  }
  if (actorType === "freelancer") {
    const [f, listing] = await Promise.all([
      Freelancer.findById(actorId).select("displayName name email").lean().catch(() => null),
      FreelancerListing.findOne({ freelancer: actorId }).select("phone city state location").lean().catch(() => null),
    ]);
    return f && { visitorType: "freelancer", visitorAccount: f._id, name: f.displayName || f.name, email: f.email, phone: listing?.phone || "", location: listing ? join(listing.city, listing.state) || listing.location : "" };
  }
  return null;
}

/**
 * Records one profile visit. Call it only for a real profile view that was actually counted (not a refresh within
 * the de-dupe window) so the count stays honest. `actor` is from actorOf(); `auth` is the decoded token when the
 * visitor is signed in. The owner viewing their own profile is skipped by the caller.
 */
export async function recordVisit({ req, providerType, providerId, providerAccount, actor, auth }) {
  try {
    if (!providerAccount) return; // sample plumbers have no owner account to show a dashboard
    const now = new Date();
    const ua = String(req.headers["user-agent"] ?? "");
    const { device, browser, os } = parseUserAgent(ua);
    const source = referrerSource(req.body?.referrer || req.headers.referer, siteHosts());
    const page = clean(req.body?.path, 200);
    // Everything we learn from this visit, registered or not.
    const common = { providerId: String(providerId), device, browser, os, source, ...(page ? { lastPage: page } : {}) };
    const registered = auth?.sub ? await registeredVisitor(auth.accountType, auth.sub) : null;

    let fields;
    if (registered) {
      fields = { registered: true, visitorKey: `${registered.visitorType}:${registered.visitorAccount}`, ...registered, ip: "", userAgent: "" };
    } else {
      const ip = (req.ip || "").replace(/^::ffff:/, "");
      fields = {
        registered: false, visitorType: "guest", visitorAccount: null,
        visitorKey: actor?.id || `ip-${crypto.createHash("sha256").update(`${ip}|${ua}`).digest("hex").slice(0, 24)}`,
        name: "", email: "", phone: "", ip, userAgent: ua.slice(0, 300),
        location: await geolocate(ip),
      };
    }

    await ProfileVisit.findOneAndUpdate(
      { providerType, providerAccount, visitorKey: fields.visitorKey },
      {
        $set: { lastVisitAt: now, ...common, ...fields },
        $setOnInsert: { firstVisitAt: now, ...(page ? { landingPage: page } : {}) },
        $inc: { visitCount: 1 },
        $push: { visits: { $each: [now], $slice: -MAX_TIMESTAMPS } },
      },
      { upsert: true },
    );
  } catch (error) {
    if (error?.code !== 11000) console.error("Visit not recorded:", error.message);
  }
}

// Maps an engagement event to the ProfileVisit counter it bumps.
const ACTION_FIELD = { call_click: "actions.call", email_click: "actions.email", website_click: "actions.website", share: "actions.share", project_view: "actions.projectViews" };

/**
 * Records that a known visitor did something on the profile (called, emailed, opened the website, shared, viewed a
 * project), marking them as engaged. Updates their existing visit row only — it never creates one, so an action
 * without a prior view is ignored. Never throws.
 */
export async function recordVisitAction({ providerType, providerAccount, event, actor, auth }) {
  try {
    const field = ACTION_FIELD[event];
    if (!providerAccount || !field) return;
    const visitorKey = auth?.sub ? `${auth.accountType}:${auth.sub}` : actor?.id;
    if (!visitorKey) return;
    await ProfileVisit.updateOne(
      { providerType, providerAccount, visitorKey },
      { $inc: { [field]: 1 }, $set: { lastActionAt: new Date() } },
    );
  } catch (error) {
    console.error("Visit action not recorded:", error.message);
  }
}
