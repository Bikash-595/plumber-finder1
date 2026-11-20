import { clearSessionCookie, readSessionCookie } from "../services/sessionCookie.js";
import { verifyAccessToken } from "../services/tokens.js";
import { revokeSessions, sessionChecked } from "../services/sessions.js";

/**
 * POST /api/auth/logout — clears the session cookie. For a business account (company/freelancer) it also bumps the
 * token version, so a token that was copied elsewhere stops working too, not just this browser's cookie.
 * No auth is required: logging out must always succeed, even with an expired or missing token.
 */
export async function logout(req, res, next) {
  try {
    const token = req.headers.authorization?.startsWith("Bearer ") ? req.headers.authorization.slice(7) : readSessionCookie(req);
    if (token) {
      try {
        const payload = verifyAccessToken(token);
        if (sessionChecked(payload.accountType)) await revokeSessions(payload.accountType, payload.sub);
      } catch { /* an invalid or expired token still logs out; just clear the cookie */ }
    }
    clearSessionCookie(res);
    res.json({ message: "Signed out." });
  } catch (error) { next(error); }
}
