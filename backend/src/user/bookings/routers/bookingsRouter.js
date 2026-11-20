import { Router } from "express";
import { rateLimit } from "../../../shared/security/rateLimit.js";
import { verifyProvider } from "../../shared/verifyProvider.js";
import { bookingsController } from "../controllers/bookingsController.js";
import { requireBookingsAccess } from "../middleware/bookingsAuth.js";
import { validateBookingRequest } from "../middleware/validateBookings.js";

// Each request notifies a plumber and can fill their day, so one customer can send a sensible number per hour.
const limitBookingRequests = rateLimit({ windowMs: 60 * 60_000, max: 15, guard: true, message: "You've sent a lot of booking requests. Please wait a while before sending more." });

// Mounted at /api/users/bookings.
export const bookingsRouter = Router();
bookingsRouter.use(requireBookingsAccess);
bookingsRouter.get("/", bookingsController.list);
bookingsRouter.post("/", limitBookingRequests, validateBookingRequest, verifyProvider, bookingsController.create);
bookingsRouter.get("/:id", bookingsController.getOne);
bookingsRouter.patch("/:id/cancel", bookingsController.cancel);
bookingsRouter.patch("/:id/confirm", bookingsController.confirm);
bookingsRouter.patch("/:id/dispute", bookingsController.dispute);
