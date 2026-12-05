import mongoose from "mongoose";
import { User } from "../../user/models/User.js";
import { Company } from "../../company/models/Company.js";
import { Freelancer } from "../../freelancer/models/Freelancer.js";
import { revokeSessions } from "../../shared/services/sessions.js";
import { sendMail } from "../../verification/services/mailer.js";
import { invalidateDirectories } from "../../../shared/business/directoryCache.js";
import { invalidateProfiles } from "../../../shared/business/profileCache.js";
import { cancelNow, stripeConfigured } from "../../../premium/services/stripe.js";
import { frontendUrl } from "../../../config/urls.js";
import { DEACTIVATION_DAYS } from "../config/accountClosure.js";
import { AccountDeletion } from "../models/AccountDeletion.js";

// Temporary closing (deactivate / reactivate) and permanent deletion of customer, company and freelancer accounts.

export const accountModels = { user: User, company: Company, freelancer: Freelancer };
const listingModels = { company: () => mongoose.model("CompanyListing"), freelancer: () => mongoose.model("FreelancerListing") };
const ownerField = { user: "user", company: "company", freelancer: "freelancer" };
const displayName = (account) => account.companyName || account.displayName || account.name || "";
const DAY_MS = 24 * 3600_000;

function clearPublicCaches(accountType, id) {
  invalidateDirectories();
  invalidateProfiles(accountType === "user" ? undefined : `${accountType}:${id}`);
}

// ---------- Temporary: deactivate / reactivate ----------

/**
 * Switches the account off: every session ends, a company's or freelancer's listing leaves the site, and the account
 * is deleted for good after DEACTIVATION_DAYS unless its owner signs in again. Returns the deletion date.
 */
export async function deactivateAccount(accountType, id, now = new Date()) {
  const Model = accountModels[accountType];
  const deleteAfter = new Date(now.getTime() + DEACTIVATION_DAYS * DAY_MS);
  let listingWasPublished = false;
  if (listingModels[accountType]) {
    const result = await listingModels[accountType]().updateMany({ [ownerField[accountType]]: id, isPublished: true }, { $set: { isPublished: false } });
    listingWasPublished = result.modifiedCount > 0;
  }
  const account = await Model.findByIdAndUpdate(id, { $set: { deactivatedAt: now, deleteAfter, listingWasPublished } }, { new: true }).lean();
  if (!account) return null;
  await revokeSessions(accountType, id); // signed out on every device
  clearPublicCaches(accountType, id);
  const restoreBy = deleteAfter.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  sendMail({
    to: account.email,
    subject: "Your Plumber Finder account is deactivated",
    text: `Hi ${displayName(account) || "there"},\n\nYour Plumber Finder account has been deactivated${listingWasPublished ? " and your listing is hidden" : ""}.\n\nChanged your mind? Just sign in before ${restoreBy} and everything comes back as it was: ${frontendUrl()}/login\n\nIf you don't sign in by then, your account and its data will be deleted permanently.\n\n— Plumber Finder`,
  }).catch(() => undefined); // the notice is a courtesy; closing never fails because of email
  return deleteAfter;
}

/** Switches a deactivated account back on (when its owner signs in). Puts the listing back if it was live. */
export async function reactivateAccount(accountType, account) {
  const Model = accountModels[accountType];
  if (!Model || !account?.deactivatedAt) return account;
  if (account.listingWasPublished && listingModels[accountType]) {
    await listingModels[accountType]().updateMany({ [ownerField[accountType]]: account._id }, { $set: { isPublished: true } });
  }
  await Model.updateOne({ _id: account._id }, { $unset: { deactivatedAt: 1, deleteAfter: 1, listingWasPublished: 1 } });
  for (const field of ["deactivatedAt", "deleteAfter", "listingWasPublished"]) {
    if (typeof account.set === "function") account.set(field, undefined); else delete account[field];
  }
  clearPublicCaches(accountType, account._id);
  return account;
}

// ---------- Permanent deletion ----------

const OPEN_BOOKINGS = ["pending", "scheduled", "in_progress", "awaiting_confirmation"];
// Records shared with the other side of a job: handled one by one below instead of being deleted outright.
const SHARED_MODELS = new Set(["UserBooking", "CustomerReview", "ReviewRequest", "Quote", "Conversation", "Message", "PremiumPayment"]);
const model = (name) => (mongoose.modelNames().includes(name) ? mongoose.model(name) : null);

/** Every collection whose documents belong to one owner through `field` (e.g. company → all company sections). */
function ownedModels(field) {
  return mongoose.modelNames()
    .filter((name) => !SHARED_MODELS.has(name) && !["User", "Company", "Freelancer", "Admin"].includes(name))
    .map((name) => mongoose.model(name))
    .filter((Model) => Model.schema.path(field)?.instance === "ObjectId");
}

async function deleteProviderData(accountType, id) {
  const listings = await listingModels[accountType]().find({ [ownerField[accountType]]: id }).select("_id").lean();
  const listingIds = listings.map((listing) => String(listing._id));
  const aboutProvider = { providerType: accountType, $or: [{ providerAccount: id }, ...(listingIds.length ? [{ providerId: { $in: listingIds } }] : [])] };
  // Customers keep their booking history; jobs that were still open are cancelled.
  const now = new Date();
  await model("UserBooking")?.updateMany({ ...aboutProvider, status: { $in: OPEN_BOOKINGS } }, {
    $set: { status: "cancelled", cancelledBy: "provider", cancelledAt: now },
    $push: { history: { status: "cancelled", by: "system", at: now } },
  });
  // Reviews, review requests and visitor statistics about a business that no longer exists.
  await Promise.all(["CustomerReview", "ReviewRequest", "ProfileActivity", "ProfileVisit", "GoogleBusinessLink", "JobNote"].map((name) => model(name)?.deleteMany(aboutProvider)));
  // A paid plan stops at once (no further charges); past payments stay as financial records.
  const subscription = await model("PremiumSubscription")?.findOne({ providerType: accountType, account: id }).lean();
  if (subscription?.stripe?.subscriptionId && stripeConfigured() && ["active", "past_due", "trialing"].includes(subscription.status)) {
    await cancelNow(subscription.stripe.subscriptionId).catch((error) => console.error("Stripe cancel on account deletion failed:", error.message));
  }
  await model("PremiumSubscription")?.deleteMany({ providerType: accountType, account: id });
}

async function deleteCustomerData(id) {
  const now = new Date();
  // Plumbers keep the jobs they did, without the customer's name or contact details; open requests are cancelled.
  await model("UserBooking")?.updateMany({ user: id, status: { $in: OPEN_BOOKINGS } }, {
    $set: { status: "cancelled", cancelledBy: "customer", cancelledAt: now },
    $push: { history: { status: "cancelled", by: "system", at: now } },
  });
  await model("UserBooking")?.updateMany({ user: id }, { $set: { customerName: "Deleted customer" }, $unset: { customerEmail: 1, customerContact: 1 } });
  await Promise.all([
    model("CustomerReview")?.deleteMany({ user: id }),
    model("ReviewRequest")?.deleteMany({ user: id }),
    model("ProfileVisit")?.deleteMany({ visitorType: "user", visitorAccount: id }),
  ]);
}

/**
 * Deletes the account and its data for good. `kind` is "permanent" (the owner asked) or "inactive" (closed and not
 * used again in time); `reason`/`details` are why (kept, without contact details, in account_deletions).
 */
export async function deleteAccountPermanently(accountType, id, { kind = "permanent", reason, details } = {}) {
  const Model = accountModels[accountType];
  const account = await Model.findById(id).lean();
  if (!account) return false;
  await revokeSessions(accountType, id).catch(() => undefined); // any copy of a session token dies at once

  if (accountType === "user") await deleteCustomerData(id);
  else await deleteProviderData(accountType, id);

  // Everything the account owns: profile sections, listing, settings, saved items, cart, addresses, ...
  await Promise.all(ownedModels(ownerField[accountType]).map((Owned) => Owned.deleteMany({ [ownerField[accountType]]: id })));
  // Things it did as a signed-in person anywhere on the site.
  await Promise.all([
    model("AccountNotification")?.deleteMany({ recipientType: accountType, recipient: id }),
    model("LoginEvent")?.deleteMany({ accountType, account: id }),
    model("BlogReaction")?.deleteMany({ accountType, account: id }),
    model("BlogCommentReaction")?.deleteMany({ accountType, account: id }),
    model("BlogComment")?.updateMany({ "author.accountType": accountType, "author.account": id }, { $set: { "author.name": "Deleted account" } }),
    model("EmailCode")?.deleteMany({ accountType, email: account.email }),
  ]);
  await AccountDeletion.create({ accountType, account: id, name: displayName(account), kind, reason, details, accountCreatedAt: account.createdAt });
  await Model.deleteOne({ _id: id });
  clearPublicCaches(accountType, id);
  return true;
}

/** Deletes accounts that were closed temporarily and not used again in time. Safe to run on several servers. */
export async function deleteExpiredAccounts(now = new Date(), limit = 25) {
  let deleted = 0;
  for (const [accountType, Model] of Object.entries(accountModels)) {
    for (let i = 0; i < limit; i += 1) {
      // Claimed atomically, so two servers never delete the same account twice.
      const claimed = await Model.findOneAndUpdate({ deleteAfter: { $lte: now }, deactivatedAt: { $ne: null } }, { $unset: { deleteAfter: 1 } }).select("_id").lean();
      if (!claimed) break;
      try {
        if (await deleteAccountPermanently(accountType, claimed._id, { kind: "inactive", reason: "inactive_after_deactivation" })) deleted += 1;
      } catch (error) {
        console.error(`Deleting expired ${accountType} account failed:`, error.message);
        await Model.updateOne({ _id: claimed._id }, { $set: { deleteAfter: now } }); // tried again on the next run
      }
    }
  }
  return deleted;
}
