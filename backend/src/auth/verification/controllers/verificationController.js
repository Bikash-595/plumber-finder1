import { accountTypes } from "../../accountTypes.js";
import { sendAuthResponse } from "../../shared/services/authResponse.js";
import { emailAuthConfig } from "../../email/config/emailAuthConfig.js";
import { CodeLimitError, consumeCode, issueCode } from "../services/emailCodes.js";
import { revokeSessions, sessionChecked } from "../../shared/services/sessions.js";

const byType = Object.fromEntries(accountTypes.map((account) => [account.accountType, account]));
const cleanEmail = (value) => (typeof value === "string" ? value.trim().toLowerCase() : "");
const badRequest = (res, message) => res.status(400).json({ message });
/**
 * Sends a code, but answers the same way when that email has hit its own send limit. Otherwise "too many requests"
 * would appear only for emails that have an account, which tells an outsider which addresses are registered.
 */
async function issueQuietly(details) {
  try { await issueCode(details); } catch (error) { if (!(error instanceof CodeLimitError)) throw error; }
}

/** POST /api/auth/verify-email { email, accountType, code } — confirms the email and logs the account in. */
export async function verifyEmail(req, res, next) {
  try {
    const email = cleanEmail(req.body?.email);
    const account = byType[req.body?.accountType];
    if (!email || !account) return badRequest(res, "email and accountType are required.");
    const record = await account.Model.findOne({ email });
    // Don't reveal whether the email exists: the same "expired code" answer either way.
    if (!record) return badRequest(res, "This code has expired. Request a new one.");
    // A valid code is ALWAYS required before a token is issued. (Previously an already-verified account was logged
    // in from the email alone — any attacker who knew the address could take the account over. Confirmed in the
    // audit as C-1 / A07-1.) Already-verified accounts have no outstanding code, so they are told to log in instead.
    const result = await consumeCode({ email, accountType: account.accountType, purpose: "verify-email", code: req.body?.code });
    if (!result.ok) {
      if (record.emailVerified !== false) return res.status(409).json({ message: "This email is already confirmed. Please log in.", alreadyVerified: true });
      return badRequest(res, result.message);
    }
    if (record.emailVerified === false) { record.emailVerified = true; await record.save(); }
    sendAuthResponse(res, record);
  } catch (error) { next(error); }
}

/** POST /api/auth/resend-code { email, accountType } — a new email-confirmation code. */
export async function resendCode(req, res, next) {
  try {
    const email = cleanEmail(req.body?.email);
    const account = byType[req.body?.accountType];
    if (!email || !account) return badRequest(res, "email and accountType are required.");
    const record = await account.Model.findOne({ email }).select("emailVerified").lean();
    // Same answer whether or not the account exists, so emails can't be probed.
    // (The 60-second "please wait" answer stays here: the person is mid-signup on this address and needs to see it.)
    if (record?.emailVerified === false) await issueCode({ email, accountType: account.accountType, purpose: "verify-email" });
    res.json({ message: `If ${email} is waiting for confirmation, a new code is on its way.` });
  } catch (error) { next(error); }
}

/** POST /api/auth/password/forgot { email, accountType } — emails a reset code if that account has a password. */
export async function forgotPassword(req, res, next) {
  try {
    const email = cleanEmail(req.body?.email);
    const account = byType[req.body?.accountType];
    if (!email || !account) return badRequest(res, "email and accountType are required.");
    const record = await account.Model.findOne({ email }).select("_id").lean();
    if (record) await issueQuietly({ email, accountType: account.accountType, purpose: "reset-password" });
    res.json({ message: `If there is an account for ${email}, we sent it a 6-digit reset code.` });
  } catch (error) { next(error); }
}

/** POST /api/auth/password/reset { email, accountType, code, password } — sets a new password and logs in. */
export async function resetPassword(req, res, next) {
  try {
    const email = cleanEmail(req.body?.email);
    const account = byType[req.body?.accountType];
    const { password } = req.body ?? {};
    if (!email || !account) return badRequest(res, "email and accountType are required.");
    if (typeof password !== "string" || password.length < emailAuthConfig.passwordMinLength) return badRequest(res, `Password must be at least ${emailAuthConfig.passwordMinLength} characters.`);
    if (Buffer.byteLength(password) > emailAuthConfig.passwordMaxBytes) return badRequest(res, `Password must be at most ${emailAuthConfig.passwordMaxBytes} bytes.`);
    const record = await account.Model.findOne({ email });
    if (!record) return badRequest(res, "This code has expired. Request a new one.");
    const result = await consumeCode({ email, accountType: account.accountType, purpose: "reset-password", code: req.body?.code });
    if (!result.ok) return badRequest(res, result.message);
    record.password = password;
    record.emailVerified = true; // the code proved they own the inbox
    await record.save();
    // Reset is also the "my account was taken over" recovery, so every existing session must end (H-1). Bumping
    // the token version here invalidates older tokens; the fresh token below carries the new version so the person
    // who reset stays logged in. (Every account type has revocable sessions now — see sessions.js.)
    if (sessionChecked(account.accountType)) {
      const bumped = await revokeSessions(account.accountType, record._id);
      record.tokenVersion = bumped.tokenVersion;
    }
    sendAuthResponse(res, record);
  } catch (error) { next(error); }
}
