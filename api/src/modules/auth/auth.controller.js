import * as authService from "./auth.service.js";
import {
  clearAuthCookies,
  setAuthCookies,
  verifyRefreshToken,
} from "./auth.utils.js";
import { REFRESH_COOKIE } from "./auth.const.js";

export const register = async (ctx) => {
  const user = await authService.register(ctx.request.body);
  setAuthCookies(ctx, user);
  ctx.status = 201;
  ctx.body = authService.toPublicUser(user);
};

export const login = async (ctx) => {
  const { email, password } = ctx.request.body;
  const user = await authService.login(email, password);
  setAuthCookies(ctx, user);
  ctx.body = authService.toPublicUser(user);
};

export const refresh = async (ctx) => {
  let payload;
  try {
    payload = verifyRefreshToken(ctx.cookies.get(REFRESH_COOKIE));
  } catch {
    clearAuthCookies(ctx);
    ctx.throw(401, "Session expirée, veuillez vous reconnecter");
  }

  const user = await authService.findUserById(payload.sub);
  if (!user) {
    clearAuthCookies(ctx);
    ctx.throw(401, "Session expirée, veuillez vous reconnecter");
  }

  setAuthCookies(ctx, user);
  ctx.body = authService.toPublicUser(user);
};

export const logout = async (ctx) => {
  clearAuthCookies(ctx);
  ctx.status = 204;
};

export const me = async (ctx) => {
  const user = await authService.findUserById(ctx.state.user.id);
  if (!user) ctx.throw(401, "Vous devez être connecté");
  ctx.body = authService.toPublicUser(user);
};
