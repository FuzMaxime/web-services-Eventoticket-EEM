import { REFRESH_TOKEN_DURATION_S } from "../../common/constants.js";
import { createRefreshToken } from "../../common/jwt.js";
import { REFRESH_COOKIE, REFRESH_COOKIE_PATH } from "./auth.const.js";

const refreshCookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: "strict",
  path: REFRESH_COOKIE_PATH,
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
