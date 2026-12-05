import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { deactivationFields } from "../../account/config/accountClosure.js";

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, required: true, trim: true, lowercase: true, unique: true },
  password: { type: String, select: false, minlength: 8 },
  googleId: { type: String, unique: true, sparse: true },
  appleId: { type: String, unique: true, sparse: true },
  phone: { type: String, trim: true, maxlength: 40 },
  address: { type: String, trim: true, maxlength: 300 },
  altPhone: { type: String, trim: true, maxlength: 40 },
  // Contact preferences shown to plumbers on bookings (see user/profile/config/profileConfig.js).
  preferredContact: { type: String, enum: ["phone", "sms", "email", null] },
  contactTime: { type: String, enum: ["anytime", "morning", "afternoon", "evening", null] },
  language: { type: String, trim: true, maxlength: 40 },
  alternateContactName: { type: String, trim: true, maxlength: 120 },
  alternateContactPhone: { type: String, trim: true, maxlength: 40 },
  // From a real ZIP code lookup at signup.
  zipCode: { type: String, trim: true, maxlength: 10 },
  city: { type: String, trim: true, maxlength: 100 },
  state: { type: String, trim: true, maxlength: 100 },
  latitude: { type: Number },
  longitude: { type: Number },
  // false until the emailed code is entered; undefined for accounts created before verification existed.
  emailVerified: { type: Boolean },
  avatarUrl: { type: String, trim: true },
  // Bumped on sign-out and password change; older tokens stop working (auth/shared/services/sessions.js).
  tokenVersion: { type: Number, default: 0 },
  ...deactivationFields,
  role: { type: String, default: "user", immutable: true },
  accountType: { type: String, default: "user", immutable: true },
}, { timestamps: true });

userSchema.pre("save", async function hashPassword() {
  if (this.isModified("password") && this.password) this.password = await bcrypt.hash(this.password, 12);
});
userSchema.methods.comparePassword = function comparePassword(password) { return bcrypt.compare(password, this.password); };

export const User = mongoose.model("User", userSchema);
