import Router from "@koa/router";
import { isDbConnected } from "./db.js";
import { validateRequest } from "./modules/shared/validator.js";
import { RegisterUserSchema } from "./modules/auth/auth.request.js";
import { register } from "./modules/auth/auth.controller.js";

export const router = new Router({ prefix: "/api/v1" });

router.get("/health", (ctx) => {
  ctx.status = isDbConnected() ? 200 : 503;
  ctx.body = { status: isDbConnected() ? "ok" : "unavailable" };
});



router.post("/users", validateRequest(RegisterUserSchema), register);
// Branchez ici les routes de vos modules.
