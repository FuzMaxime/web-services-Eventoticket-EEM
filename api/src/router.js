import Router from "@koa/router";
import { isDbConnected } from "./db.js";
import { validateRequest } from "./middleware.js";
import { LoginSchema, RegisterUserSchema } from "./modules/auth/auth.request.js";
import * as auth from "./modules/auth/auth.controller.js";
import { protectedRoute } from "./modules/auth/auth.middleware.js";
import { loginRateLimit } from "./modules/auth/login-rate-limit.js";
import { API_PREFIX } from "./modules/auth/auth.const.js";

export const router = new Router({ prefix: API_PREFIX });

router.get("/health", (ctx) => {
  ctx.status = isDbConnected() ? 200 : 503;
  ctx.body = { status: isDbConnected() ? "ok" : "unavailable" };
});

// auth
router.post("/users", validateRequest(RegisterUserSchema), auth.register);
router.get("/users/me", protectedRoute, auth.me);
router.post("/tokens", validateRequest(LoginSchema), loginRateLimit, auth.login);
router.post("/access-tokens", auth.refresh);
router.delete("/tokens", auth.logout);

// Branchez ici les routes de vos modules.
