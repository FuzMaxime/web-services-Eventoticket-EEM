import Router from "@koa/router";
import { isDbConnected } from "./db.js";
import { validateRequest } from "./middleware.js";
import { RegisterUserSchema } from "./modules/auth/auth.request.js";
import { register } from "./modules/auth/auth.controller.js";
import { bookingRouter } from "./modules/booking/booking.routes.js";
import { paymentRouter } from "./modules/payment/payment.routes.js";
import { ticketRouter } from "./modules/booking/ticket.routes.js";

export const router = new Router({ prefix: "/api/v1" });

router.get("/health", (ctx) => {
  ctx.status = isDbConnected() ? 200 : 503;
  ctx.body = { status: isDbConnected() ? "ok" : "unavailable" };
});



router.post("/users", validateRequest(RegisterUserSchema), register);
// Branchez ici les routes de vos modules.
router.use(bookingRouter.routes(), bookingRouter.allowedMethods());
router.use(paymentRouter.routes(), paymentRouter.allowedMethods());
router.use(ticketRouter.routes(), ticketRouter.allowedMethods());
