import Router from "@koa/router";
import { API_PREFIX } from "./common/constants.js";
import { isDbConnected } from "./db/index.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { bookingRouter } from "./modules/booking/booking.routes.js";
import { ticketRouter } from "./modules/booking/ticket.routes.js";
import { catalogRouter } from "./modules/catalog/catalog.routes.js";
import { paymentRouter } from "./modules/payment/payment.routes.js";

export const router = new Router({ prefix: API_PREFIX });

router.get("/health", (ctx) => {
  ctx.status = isDbConnected() ? 200 : 503;
  ctx.body = { status: isDbConnected() ? "ok" : "unavailable" };
});

// Les modules ne s'importent pas entre eux : ce routeur est le seul à les connaître.
for (const moduleRouter of [authRouter, catalogRouter, bookingRouter, ticketRouter, paymentRouter]) {
  router.use(moduleRouter.routes(), moduleRouter.allowedMethods());
}
