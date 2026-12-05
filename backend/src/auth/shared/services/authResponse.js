import { reactivateAccount } from "../../account/services/accountClosure.js";
import { LoginEvent, maskIp } from "../models/LoginEvent.js";
import { createAccessToken } from "./tokens.js";
import { setSessionCookie } from "./sessionCookie.js";

/** Account data safe to send to the browser (never the password hash). */
export function publicAccount(account) {
  const result = account.toObject ? account.toObject() : { ...account };
  delete result.password;
  delete result.tokenVersion;
  return result;
}

/**
 * Every sign-in method answers the same way: the token as an HttpOnly cookie, plus the token and account in the body.
 * Signing in to a temporarily closed account opens it again (its listing comes back) before the answer is sent.
 */
export async function sendAuthResponse(res, account, status = 200) {
  if (account?.deactivatedAt) {
    try { await reactivateAccount(account.accountType, account); } catch (error) { return res.req?.next ? res.req.next(error) : res.status(500).json({ message: "Internal server error." }); }
  }
  recordLogin(res.req, account);
  const token = createAccessToken(account);
  setSessionCookie(res, token); // the browser keeps the session here; page JavaScript never sees it
  res.status(status).json({ token, account: publicAccount(account) });
}

/** Remembers a sign-in for the owner's "Recent sign-ins" list (never blocks the login). */
function recordLogin(req, account) {
  if (!req || !["user", "company", "freelancer"].includes(account.accountType)) return;
  const method = (req.path.split("/").filter(Boolean).at(-1) || "login").slice(0, 20);
  LoginEvent.create({ accountType: account.accountType, account: account._id, method, ip: maskIp(req.ip), userAgent: String(req.headers["user-agent"] ?? "").slice(0, 300) }).catch(() => undefined);
}

/** "This account uses Google sign-in." for accounts that have no password. */
export function socialOnlyMessage(account) {
  const providers = [account.googleId && "Google", account.appleId && "Apple"].filter(Boolean);
  return `This account uses ${providers.join(" or ") || "social"} sign-in. Please continue with ${providers[0] || "that provider"}.`;
}
