import jwt from "jsonwebtoken";
import { config } from "./config.js";
import {
  ACCESS_TOKEN_DURATION_S,
  REFRESH_TOKEN_DURATION_S,
  TOKEN_TYPE_ACCESS,
  TOKEN_TYPE_REFRESH,
} from "./constants.js";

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
