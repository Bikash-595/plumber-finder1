import { ProfileVisit } from "../../../activity/ProfileVisit.js";
import { sideOf } from "../../../shared/business/sides.js";
import { toId } from "../../dashboard/services/metrics.js";

// The "Profile Visitors" list for a company or freelancer dashboard (shared; the side comes from the token).
// Shows who visited this account's public profile, how many times, and when — registered visitors with their
// details, anonymous ones with their IP and best-effort location. The dashboard exports it and highlights repeats.

const LIMIT = 500; // most recent visitors returned to the dashboard (it filters/sorts/export client-side)

function shape(doc) {
  const a = doc.actions || {};
  const actionTotal = (a.call || 0) + (a.email || 0) + (a.website || 0) + (a.share || 0) + (a.projectViews || 0);
  return {
    id: String(doc._id),
    registered: doc.registered,
    visitorType: doc.visitorType,
    name: doc.name || (doc.registered ? "Registered user" : "Anonymous visitor"),
    email: doc.email || "",
    phone: doc.phone || "",
    location: doc.location || "",
    ip: doc.registered ? "" : doc.ip || "",
    device: doc.device || "",
    browser: doc.browser || "",
    os: doc.os || "",
    source: doc.source || "Direct",
    landingPage: doc.landingPage || "",
    lastPage: doc.lastPage || "",
    visitCount: doc.visitCount || 0,
    repeat: (doc.visitCount || 0) > 1,
    actions: { call: a.call || 0, email: a.email || 0, website: a.website || 0, share: a.share || 0, projectViews: a.projectViews || 0 },
    engaged: actionTotal > 0,
    lastActionAt: doc.lastActionAt || null,
    firstVisitAt: doc.firstVisitAt,
    lastVisitAt: doc.lastVisitAt,
    visits: (doc.visits || []).slice(-30).reverse(), // most recent first
  };
}

/** GET /visitors — everyone who viewed this account's profile, newest visit first. */
export async function getVisitors(req, res, next) {
  try {
    const { type } = sideOf(req);
    const account = toId(req.auth.sub);
    const docs = await ProfileVisit.find({ providerType: type, providerAccount: account }).sort({ lastVisitAt: -1 }).limit(LIMIT).lean();
    const rows = docs.map(shape);
    res.json({
      data: {
        visitors: rows,
        summary: {
          total: rows.length,
          registered: rows.filter((r) => r.registered).length,
          anonymous: rows.filter((r) => !r.registered).length,
          repeat: rows.filter((r) => r.repeat).length,
          engaged: rows.filter((r) => r.engaged).length,
          visits: rows.reduce((sum, r) => sum + r.visitCount, 0),
        },
      },
    });
  } catch (error) { next(error); }
}
