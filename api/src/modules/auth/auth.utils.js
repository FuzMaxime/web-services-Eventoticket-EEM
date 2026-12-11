import jwt from "jsonwebtoken";
import { config } from "../../config.js";
import {
  ACCESS_TOKEN_DURATION_S,
  REFRESH_TOKEN_DURATION_S,
  REFRESH_COOKIE,
  TOKEN_TYPE_ACCESS,
  TOKEN_TYPE_REFRESH,
} from "./auth.const.js";

export { httpError } from "../../errors.js";

const ALGORITHM = "HS256";

export const createAccessToken = (user) =>
  jwt.sign(
    { sub: String(user._id), role: user.role, typ: TOKEN_TYPE_ACCESS },
    config.jwtAccessSecret,
    { algorithm: ALGORITHM, expiresIn: ACCESS_TOKEN_DURATION_S },
  );

export const createRefreshToken = (user) =>
  jwt.sign({ sub: String(user._id), typ: TOKEN_TYPE_REFRESH }, config.jwtRefreshSecret, {
    algorithm: ALGORITHM,
    expiresIn: REFRESH_TOKEN_DURATION_S,
  });

// Vérifie la signature (algorithme imposé), l'expiration et le type du jeton.
const verifyToken = (token, secret, type) => {
  const payload = jwt.verify(token, secret, { algorithms: [ALGORITHM] });
  if (payload.typ !== type) throw new jwt.JsonWebTokenError("type de jeton invalide");
  return payload;
};

export const verifyAccessToken = (token) =>
  verifyToken(token, config.jwtAccessSecret, TOKEN_TYPE_ACCESS);

export const verifyRefreshToken = (token) =>
  verifyToken(token, config.jwtRefreshSecret, TOKEN_TYPE_REFRESH);

const refreshCookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: "strict",
  path: "/api/v1/access-tokens",
};

// Koa refuse d'envoyer un cookie Secure sur une connexion non chiffrée (HTTP en local) :
// on le déclare explicitement comme sûr. Chrome et Firefox acceptent Secure sur localhost.
export const setRefreshCookie = (ctx, user) => {
  ctx.cookies.secure = true;
  ctx.cookies.set(REFRESH_COOKIE, createRefreshToken(user), {
    ...refreshCookieOptions,
    maxAge: REFRESH_TOKEN_DURATION_S * 1000, // Koa attend des millisecondes
  });
};

// Même chemin et mêmes attributs que le cookie posé, sinon le navigateur ne l'efface pas.
export const clearRefreshCookie = (ctx) => {
  ctx.cookies.secure = true;
  ctx.cookies.set(REFRESH_COOKIE, null, refreshCookieOptions);
};
