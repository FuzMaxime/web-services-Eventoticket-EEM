import jwt from "jsonwebtoken";
import { config } from "../../config.js";
import {
  ACCESS_TOKEN_DURATION_S,
  REFRESH_TOKEN_DURATION_S,
  ACCESS_COOKIE,
  REFRESH_COOKIE,
} from "./auth.const.js";

export const createAccessToken = (user) =>
  jwt.sign({ sub: String(user._id), role: user.role }, config.jwtAccessSecret, {
    expiresIn: ACCESS_TOKEN_DURATION_S,
  });

export const createRefreshToken = (user) =>
  jwt.sign({ sub: String(user._id) }, config.jwtRefreshSecret, {
    expiresIn: REFRESH_TOKEN_DURATION_S,
  });

export const verifyAccessToken = (token) =>
  jwt.verify(token, config.jwtAccessSecret);

export const verifyRefreshToken = (token) =>
  jwt.verify(token, config.jwtRefreshSecret);

const cookieOptions = (maxAgeSeconds) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  maxAge: maxAgeSeconds * 1000, // Koa attend des millisecondes
});

export const setAuthCookies = (ctx, user) => {
  ctx.cookies.set(
    ACCESS_COOKIE,
    createAccessToken(user),
    cookieOptions(ACCESS_TOKEN_DURATION_S),
  );
  ctx.cookies.set(
    REFRESH_COOKIE,
    createRefreshToken(user),
    cookieOptions(REFRESH_TOKEN_DURATION_S),
  );
};

export const clearAuthCookies = (ctx) => {
  ctx.cookies.set(ACCESS_COOKIE, null);
  ctx.cookies.set(REFRESH_COOKIE, null);
};

// Erreur HTTP lisible par le gestionnaire d'erreurs global
export const httpError = (status, message) =>
  Object.assign(new Error(message), { status, expose: true });
