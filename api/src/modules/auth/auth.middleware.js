import { verifyAccessToken } from "./auth.utils.js";
import {ACCESS_COOKIE} from "./auth.const.js"

const extractToken = (ctx) => {
  const cookie = ctx.cookies.get(ACCESS_COOKIE);
  if (cookie) return cookie;
  const [scheme, value] = (ctx.get("Authorization") || "").split(" ");
  return scheme === "Bearer" && value ? value : null;
};

export const protectedRoute = async (ctx, next) => {
  const token = extractToken(ctx);
  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    ctx.status = 401;
    ctx.body = { message: "Vous devez être connecté" };
    return;
  }

  ctx.state.user = { id: payload.sub, role: payload.role };
  await next();
};

export const requireRole = (...roles) => {
  return async (ctx, next) => {
    if (!roles.includes(ctx.state.user?.role)) {
      ctx.status = 403;
      ctx.body = { message: "Accès réservé" };
      return;
    }
    await next();
  };
};
