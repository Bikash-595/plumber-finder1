import { Router } from "express";
import { getVisitors } from "../../../company/visitors/controllers/visitorsController.js";
import { requireVisitorsAccess } from "../middleware/visitorsAuth.js";

// Mounted at /api/freelancers/visitors (shared controller; the side comes from the token).
export const freelancerVisitorsRouter = Router();
freelancerVisitorsRouter.use(requireVisitorsAccess);
freelancerVisitorsRouter.get("/", getVisitors);
