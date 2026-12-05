import { Router } from "express";
import { requireAuth } from "../../shared/middleware/requireAuth.js";
import { rateLimit } from "../../../shared/security/rateLimit.js";
import { closureOptions, deactivate, deletePermanently } from "../controllers/accountClosureController.js";

// Mounted at /api/auth/account. Customers, companies and freelancers close their own account here (admins can't).
const ownersOnly = (req, res, next) => (["user", "company", "freelancer"].includes(req.auth.accountType) ? next() : res.status(403).json({ message: "This account can't be closed here." }));
// The delete form checks the password: slow down guessing.
const limitClosing = rateLimit({ windowMs: 15 * 60_000, max: 10, guard: true, message: "Too many attempts. Please wait a few minutes and try again." });

export const accountClosureRouter = Router();
accountClosureRouter.use(requireAuth(), ownersOnly);
accountClosureRouter.get("/closure", closureOptions);
accountClosureRouter.post("/deactivate", limitClosing, deactivate);
accountClosureRouter.post("/delete", limitClosing, deletePermanently);
