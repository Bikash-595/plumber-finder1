import { Router } from "express";
import { adminAuthRouter } from "./admin/routers/adminAuthRouter.js";
import { companyAuthRouter } from "./company/routers/companyAuthRouter.js";
import { unifiedLoginRouter } from "./email/routers/unifiedLoginRouter.js";
import { freelancerAuthRouter } from "./freelancer/routers/freelancerAuthRouter.js";
import { userAuthRouter } from "./user/routers/userAuthRouter.js";
import { verificationRouter } from "./verification/routers/verificationRouter.js";
import { logout } from "./shared/controllers/logoutController.js";
import { accountClosureRouter } from "./account/routers/accountClosureRouter.js";

// Mounted at /api/auth.
//   POST /login                                   email login for any account type
//   /users | /companies | /freelancers            POST /signup, /login, /google, /apple · GET /me
//   /admins                                       POST /login · GET /me (admin app only; no signup)
export const authRouter = Router();
authRouter.post("/logout", logout);
// Close your own account: GET /account/closure, POST /account/deactivate (temporary), POST /account/delete (permanent).
authRouter.use("/account", accountClosureRouter);
authRouter.use(unifiedLoginRouter);
authRouter.use(verificationRouter); // POST /verify-email, /resend-code, /password/forgot, /password/reset
authRouter.use("/users", userAuthRouter);
authRouter.use("/companies", companyAuthRouter);
authRouter.use("/freelancers", freelancerAuthRouter);
authRouter.use("/admins", adminAuthRouter);
