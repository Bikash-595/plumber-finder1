// Closing an account (customers, companies and freelancers) — two ways:
//   temporary: the account is switched off (signed out everywhere, listing hidden) and is deleted for good when it
//              isn't used for DEACTIVATION_DAYS. Signing in again within that time switches it back on.
//   permanent: the account and its data are deleted at once; the owner says why (one of DELETION_REASONS).

export const DEACTIVATION_DAYS = 30;

export const DELETION_REASONS = [
  { id: "not_useful", label: "I don't find Plumber Finder useful" },
  { id: "found_alternative", label: "I found another service" },
  { id: "privacy", label: "Privacy concerns" },
  { id: "too_many_emails", label: "Too many emails or notifications" },
  { id: "bad_experience", label: "I had a bad experience" },
  { id: "duplicate_account", label: "I have another account" },
  { id: "closing_business", label: "I'm closing my business" },
  { id: "other", label: "Something else" },
];

export const DELETION_REASON_IDS = DELETION_REASONS.map((reason) => reason.id);

/** The text typed to confirm a permanent deletion. */
export const DELETE_CONFIRMATION = "DELETE";

/** Shared fields on every account model (User, Company, Freelancer). */
export const deactivationFields = {
  // Set while the account is temporarily closed.
  deactivatedAt: { type: Date },
  // When the closed account is deleted for good (cleared when the owner signs in again).
  deleteAfter: { type: Date, index: { sparse: true } },
  // Whether the public listing was live before closing (it goes live again on return).
  listingWasPublished: { type: Boolean },
};
