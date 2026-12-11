import { httpError } from "./errors.js";
import { verifyAccessToken } from "./jwt.js";
import { WWW_AUTHENTICATE } from "./constants.js";

// Le jeton d'accès n'est lu que dans l'en-tête Authorization: Bearer.
const extractBearerToken = (ctx) => {
  const [scheme, value, ...rest] = (ctx.get("Authorization") || "").split(" ");
  return scheme?.toLowerCase() === "bearer" && value && rest.length === 0 ? value : null;
};

export const protectedRoute = async (ctx, next) => {
  const token = extractBearerToken(ctx);
  if (!token) {
    throw httpError(401, "Vous devez être connecté", {
      headers: { "WWW-Authenticate": WWW_AUTHENTICATE },
    });
  }

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    throw httpError(401, "Jeton invalide ou expiré", {
      headers: { "WWW-Authenticate": `${WWW_AUTHENTICATE}, error="invalid_token"` },
    });
  }

  ctx.state.user = { id: payload.sub, role: payload.role };
  await next();
};

export const requireRole = (...roles) => {
  return async (ctx, next) => {
    if (!roles.includes(ctx.state.user?.role)) {
      throw httpError(403, "Accès réservé");
    }
    await next();
  };
};
