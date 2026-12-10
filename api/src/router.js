import Router from "@koa/router";
import { isDbConnected } from "./db.js";
import { validateRequest } from "./middleware.js";
import {
  LoginSchema,
  RegisterUserSchema,
} from "./modules/auth/auth.request.js";
import * as auth from "./modules/auth/auth.controller.js";
import { protectedRoute , requireRole} from "./modules/auth/auth.middleware.js";

export const router = new Router({ prefix: "/api/v1" });

router.get("/health", (ctx) => {
  ctx.status = isDbConnected() ? 200 : 503;
  ctx.body = { status: isDbConnected() ? "ok" : "unavailable" };
});

// auth
router.post("/users", validateRequest(RegisterUserSchema), auth.register);
router.get("/users/me", protectedRoute, auth.me);
router.post("/tokens", validateRequest(LoginSchema), auth.login);
router.post("/access-tokens", auth.refresh);
router.delete("/tokens", auth.logout);

// test des middlewares

router.get("/test", protectedRoute, requireRole("organizer"), async (ctx) => {
  ctx.ok();
});

// Branchez ici les routes de vos modules.
