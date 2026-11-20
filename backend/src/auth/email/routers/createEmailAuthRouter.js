import { Router } from "express";
import { loginRateLimit } from "../../shared/middleware/loginRateLimit.js";
import { rateLimit } from "../../../shared/security/rateLimit.js";
import { createEmailAuthController } from "../controllers/createEmailAuthController.js";
import { validateEmailLogin, validateEmailSignup } from "../middleware/validateEmailAuth.js";

// One visitor can open a handful of accounts an hour — not thousands (fake listings, spam, filling the database).
const limitSignups = rateLimit({ windowMs: 60 * 60_000, max: 10, by: "client", guard: true, coarse: 30, message: "Too many new accounts from this device. Please try again later." });

/** POST /signup and POST /login for one account type (mounted under /api/auth/<type>). */
export function createEmailAuthRouter(account) {
  const controller = createEmailAuthController(account);
  const router = Router();
  // Account types can add their own signup checks (customers: a real ZIP code).
  router.post("/signup", limitSignups, validateEmailSignup(account), ...(account.signupMiddleware ?? []), controller.signup);
  router.post("/login", loginRateLimit, validateEmailLogin, controller.login);
  return router;
}
