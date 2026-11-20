import { Router } from "express";
import { getVisitors } from "../controllers/visitorsController.js";
import { requireVisitorsAccess } from "../middleware/visitorsAuth.js";

// Mounted at /api/companies/visitors.
export const companyVisitorsRouter = Router();
companyVisitorsRouter.use(requireVisitorsAccess);
companyVisitorsRouter.get("/", getVisitors);
