import { API_PREFIX } from "../../common/constants.js";
import { httpError } from "../../common/errors.js";
import { createAccessToken, verifyRefreshToken } from "../../common/jwt.js";
import * as authService from "./auth.service.js";
import { clearRefreshCookie, setRefreshCookie } from "./auth.utils.js";
import { REFRESH_COOKIE } from "./auth.const.js";

const sessionExpired = () => httpError(401, "Session expirée, veuillez vous reconnecter");

export const register = async (ctx) => {
  const user = await authService.register(ctx.request.body);
  ctx.status = 201;
  ctx.set("Location", `${API_PREFIX}/users/me`);
  ctx.body = authService.toPublicUser(user);
};

export const login = async (ctx) => {
  const { email, password } = ctx.request.body;
  const user = await authService.login(email, password);
  setRefreshCookie(ctx, user);
  ctx.set("Cache-Control", "no-store");
  ctx.status = 201;
  ctx.body = { accessToken: createAccessToken(user) };
};

export const refresh = async (ctx) => {
  let payload;
  try {
    payload = verifyRefreshToken(ctx.cookies.get(REFRESH_COOKIE));
  } catch {
    clearRefreshCookie(ctx);
    throw sessionExpired();
  }

  const user = await authService.findUserById(payload.sub);
  if (!user) {
    clearRefreshCookie(ctx);
    throw sessionExpired();
  }

  ctx.set("Cache-Control", "no-store");
  ctx.status = 201;
  ctx.body = { accessToken: createAccessToken(user) };
};

export const logout = async (ctx) => {
  clearRefreshCookie(ctx);
  ctx.status = 204;
};

export const me = async (ctx) => {
  const user = await authService.findUserById(ctx.state.user.id);
  if (!user) throw httpError(401, "Vous devez être connecté");
  ctx.body = authService.toPublicUser(user);
};
