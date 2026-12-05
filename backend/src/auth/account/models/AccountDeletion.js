import mongoose from "mongoose";

// One row per deleted account: why it went (for the team to learn from). No email or other contact details are kept.
const accountDeletionSchema = new mongoose.Schema({
  accountType: { type: String, enum: ["user", "company", "freelancer"], required: true },
  account: { type: mongoose.Schema.Types.ObjectId, required: true },
  name: { type: String, trim: true, maxlength: 150 },
  // "permanent": the owner deleted it; "inactive": closed temporarily and not used again in time.
  kind: { type: String, enum: ["permanent", "inactive"], required: true },
  reason: { type: String, trim: true, maxlength: 40 },
  details: { type: String, trim: true, maxlength: 1000 },
  accountCreatedAt: { type: Date },
  deletedAt: { type: Date, default: Date.now, index: true },
}, { collection: "account_deletions" });

export const AccountDeletion = mongoose.model("AccountDeletion", accountDeletionSchema);
