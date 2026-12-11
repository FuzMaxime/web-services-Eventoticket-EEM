import Router from "@koa/router";
import { protectedRoute } from "../../common/auth.middleware.js";
import { validateRequest } from "../../common/middleware.js";
import * as auth from "./auth.controller.js";
import { LoginSchema, RegisterUserSchema } from "./auth.request.js";
import { loginRateLimit } from "./login-rate-limit.js";

// Pas de préfixe ici : /api/v1 est ajouté par le routeur principal (src/router.js).
export const authRouter = new Router();

authRouter.post("/users", validateRequest(RegisterUserSchema), auth.register);
authRouter.get("/users/me", protectedRoute, auth.me);
authRouter.post("/tokens", validateRequest(LoginSchema), loginRateLimit, auth.login);
authRouter.post("/access-tokens", auth.refresh);
authRouter.delete("/tokens", auth.logout);
