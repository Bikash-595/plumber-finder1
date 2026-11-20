import { requireAuth } from "../../../auth/shared/middleware/requireAuth.js";

export const requireVisitorsAccess = requireAuth("company");
