import { clearSessionCookie } from "../../shared/services/sessionCookie.js";
import { DEACTIVATION_DAYS, DELETE_CONFIRMATION, DELETION_REASON_IDS, DELETION_REASONS } from "../config/accountClosure.js";
import { accountModels, deactivateAccount, deleteAccountPermanently } from "../services/accountClosure.js";

const clean = (value, max) => String(value ?? "").trim().slice(0, max);

/** GET /api/auth/account/closure — what the "close account" panel needs: the reasons, the grace period, password or not. */
export async function closureOptions(req, res, next) {
  try {
    const account = await accountModels[req.auth.accountType].findById(req.auth.sub).select("+password").lean();
    if (!account) return res.status(404).json({ message: "Account not found." });
    res.json({ data: { hasPassword: Boolean(account.password), deactivationDays: DEACTIVATION_DAYS, reasons: DELETION_REASONS, confirmation: DELETE_CONFIRMATION } });
  } catch (error) { next(error); }
}

/** POST /api/auth/account/deactivate — closes the account for now (no reason needed); signing in again reopens it. */
export async function deactivate(req, res, next) {
  try {
    const deleteAfter = await deactivateAccount(req.auth.accountType, req.auth.sub);
    if (!deleteAfter) return res.status(404).json({ message: "Account not found." });
    clearSessionCookie(res);
    res.json({ message: `Your account is deactivated. Sign in within ${DEACTIVATION_DAYS} days to restore it; after that it is deleted permanently.`, data: { deleteAfter } });
  } catch (error) { next(error); }
}

/**
 * POST /api/auth/account/delete — deletes the account and its data now. Body: { reason, details?, confirm: "DELETE",
 * password } (password only for accounts that have one; Google/Apple-only accounts confirm by typing DELETE).
 */
export async function deletePermanently(req, res, next) {
  try {
    const { accountType, sub } = req.auth;
    const reason = clean(req.body?.reason, 40);
    const details = clean(req.body?.details, 1000);
    const errors = {};
    if (!DELETION_REASON_IDS.includes(reason)) errors.reason = "Please tell us why you are deleting your account.";
    if (reason === "other" && details.length < 5) errors.details = "Please tell us a little more.";
    if (clean(req.body?.confirm, 20) !== DELETE_CONFIRMATION) errors.confirm = `Type ${DELETE_CONFIRMATION} to confirm.`;
    const account = await accountModels[accountType].findById(sub).select("+password");
    if (!account) return res.status(404).json({ message: "Account not found." });
    if (account.password && !(typeof req.body?.password === "string" && req.body.password && await account.comparePassword(req.body.password))) {
      errors.password = "Your password is not correct.";
    }
    if (Object.keys(errors).length) return res.status(400).json({ message: Object.values(errors)[0], errors });

    await deleteAccountPermanently(accountType, sub, { kind: "permanent", reason, details });
    clearSessionCookie(res);
    res.json({ message: "Your account and its data have been deleted." });
  } catch (error) { next(error); }
}
