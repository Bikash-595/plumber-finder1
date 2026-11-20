import mongoose from "mongoose";

// One row per visitor per plumber profile, for the "Profile Visitors" list in the company/freelancer dashboard.
// A registered visitor is identified by their account (name, email, phone, location kept as a snapshot); an
// anonymous visitor by their browser id or a hash, with IP and best-effort location. Each counted visit appends a
// timestamp to `visits` and bumps `visitCount`, so a repeat visitor stands out. A "visit" is one profile view per
// 30-minute window (the same de-duplication the activity feed uses), so refreshing a page doesn't inflate it.

const MAX_TIMESTAMPS = 100; // keep the most recent visit times per visitor (older ones drop off)

const profileVisitSchema = new mongoose.Schema({
  providerType: { type: String, enum: ["company", "freelancer"], required: true },
  providerAccount: { type: mongoose.Schema.Types.ObjectId, required: true }, // the profile owner (dashboard scopes by this)
  providerId: { type: String, required: true, trim: true, maxlength: 64 },
  // Identifies the visitor within this profile: "user:<id>" / "company:<id>" / "freelancer:<id>" for registered,
  // else the browser's anonymous id or an IP+agent hash.
  visitorKey: { type: String, required: true, maxlength: 90 },
  registered: { type: Boolean, default: false },
  visitorType: { type: String, enum: ["user", "company", "freelancer", "guest"], default: "guest" },
  visitorAccount: { type: mongoose.Schema.Types.ObjectId, default: null },
  // Snapshot of who they are, taken at the visit (so the list still reads well if they later change details).
  name: { type: String, trim: true, maxlength: 150 },
  email: { type: String, trim: true, maxlength: 160 },
  phone: { type: String, trim: true, maxlength: 40 },
  location: { type: String, trim: true, maxlength: 160 }, // "Austin, TX" (registered) or "City, Country" (guest)
  ip: { type: String, trim: true, maxlength: 64 }, // anonymous visitors only
  userAgent: { type: String, trim: true, maxlength: 300 },
  // How they arrived and on what (from the latest visit).
  device: { type: String, trim: true, maxlength: 20 },   // Mobile | Tablet | Desktop
  browser: { type: String, trim: true, maxlength: 30 },
  os: { type: String, trim: true, maxlength: 30 },
  source: { type: String, trim: true, maxlength: 60 },   // "Google", "Direct", a domain…
  landingPage: { type: String, trim: true, maxlength: 200 }, // the page their first visit opened on
  lastPage: { type: String, trim: true, maxlength: 200 },
  visitCount: { type: Number, default: 0 },
  firstVisitAt: { type: Date },
  lastVisitAt: { type: Date },
  visits: { type: [Date], default: [] },
  // What they did on the profile (contact attempts etc.) — an "engaged" visitor is a warm lead.
  actions: {
    call: { type: Number, default: 0 },
    email: { type: Number, default: 0 },
    website: { type: Number, default: 0 },
    share: { type: Number, default: 0 },
    projectViews: { type: Number, default: 0 },
  },
  lastActionAt: { type: Date, default: null },
}, { timestamps: true, collection: "profile_visits" });

// One row per visitor per profile; the dashboard lists a profile's visitors newest-first.
profileVisitSchema.index({ providerType: 1, providerAccount: 1, visitorKey: 1 }, { unique: true });
profileVisitSchema.index({ providerAccount: 1, lastVisitAt: -1 });

export { MAX_TIMESTAMPS };
export const ProfileVisit = mongoose.model("ProfileVisit", profileVisitSchema);
