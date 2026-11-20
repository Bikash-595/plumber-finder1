import { Router } from "express";
import { rateLimit } from "../shared/security/rateLimit.js";
import { verifyAccessToken } from "../auth/shared/services/tokens.js";
import { readSessionCookie } from "../auth/shared/services/sessionCookie.js";
import { actorOf, isBot, recordActivity, resolveProvider } from "./recordActivity.js";
import { recordVisit, recordVisitAction } from "./recordVisit.js";

// Events the site sends from profile pages. Bookings, blog reads, compares, and saves are recorded by the server.
const CLIENT_EVENTS = ["profile_view", "project_view", "call_click", "email_click", "website_click", "share"];

/** Mounted at /api/activity. POST / { providerType, providerId, event, target?, providerName?, visitorId? } — anyone. */
// A real visitor produces a few events a minute; a script inflating someone's numbers produces thousands.
const limitEvents = rateLimit({ windowMs: 60_000, max: 90, by: "client", guard: true, message: "Too many requests." });

export const activityRouter = Router();
activityRouter.post("/", limitEvents, async (req, res, next) => {
  try {
    const { providerType, providerId, event, target, providerName } = req.body ?? {};
    if (!CLIENT_EVENTS.includes(event)) return res.status(400).json({ message: "Unknown activity." });
    const provider = await resolveProvider(providerType, String(providerId ?? ""));
    if (!provider) return res.status(404).json({ message: "That plumber is not available." });
    let auth = null;
    // The browser sends the session as an HttpOnly cookie now; a Bearer header still works for other clients.
    const token = (req.headers.authorization?.startsWith("Bearer ") ? req.headers.authorization.slice(7) : null) || readSessionCookie(req);
    if (token) { try { auth = verifyAccessToken(token); } catch { auth = null; } }
    const cleanTarget = target && typeof target === "object" ? { id: String(target.id ?? "").slice(0, 120) || undefined, title: String(target.title ?? "").slice(0, 200) || undefined } : undefined;
    const actor = actorOf(req, auth);
    const stored = isBot(req) ? false : await recordActivity({
      providerType, providerId: String(providerId), providerAccount: provider.account,
      providerName: provider.name ?? (typeof providerName === "string" ? providerName.slice(0, 150) : undefined),
      event, target: cleanTarget, actor,
    });
    // A genuine, newly-counted profile view also goes to the owner's "Profile Visitors" list (never the owner's own
    // view: recordActivity returns false for that). Fire-and-forget so it never delays the response.
    if (stored && event === "profile_view") {
      recordVisit({ req, providerType, providerId: String(providerId), providerAccount: provider.account, actor, auth }).catch(() => undefined);
    } else if (stored && provider.account) {
      // A contact click, share or project view: mark the visitor engaged (updates their visit row if they have one).
      recordVisitAction({ providerType, providerAccount: provider.account, event, actor, auth }).catch(() => undefined);
    }
    res.status(stored ? 201 : 200).json({ data: { recorded: stored } });
  } catch (error) { next(error); }
});
