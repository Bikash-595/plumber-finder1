import { Router } from "express";
import { rateLimit } from "../../../shared/security/rateLimit.js";
import { forgotPassword, resendCode, resetPassword, verifyEmail } from "../controllers/verificationController.js";

// Each code already has its own limits per email (5 tries per code, 5 sends per hour, 60 s between sends). These
// limits are per VISITOR: without them one person could make the site email thousands of strangers, or try codes
// against many accounts.
const limitSends = rateLimit({ windowMs: 15 * 60_000, max: 8, by: "client", guard: true, coarse: 10, message: "Too many code requests. Please wait a few minutes and try again." });
const limitChecks = rateLimit({ windowMs: 15 * 60_000, max: 30, by: "client", guard: true, coarse: 10, message: "Too many attempts. Please wait a few minutes and try again." });

// Mounted at /api/auth. accountType is "user", "company", or "freelancer".
//   POST /verify-email      { email, accountType, code }            -> token (account confirmed)
//   POST /resend-code       { email, accountType }                  -> new confirmation code
//   POST /password/forgot   { email, accountType }                  -> reset code by email
//   POST /password/reset    { email, accountType, code, password }  -> token (password changed)
export const verificationRouter = Router();
verificationRouter.post("/verify-email", limitChecks, verifyEmail);
verificationRouter.post("/resend-code", limitSends, resendCode);
verificationRouter.post("/password/forgot", limitSends, forgotPassword);
verificationRouter.post("/password/reset", limitChecks, resetPassword);
