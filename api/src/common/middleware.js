import { STATUS_CODES } from "node:http";
import mongoose from "mongoose";
import { WWW_AUTHENTICATE } from "./constants.js";
import { httpError } from "./errors.js";

// Détail par champ d'une erreur de validation zod.
const toFieldErrors = (error) =>
  error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message }));

// Valide le corps de la requête avec un schéma zod et le remplace par la valeur nettoyée.
export const validateRequest = (schema) => {
  return async (ctx, next) => {
    const result = schema.safeParse(ctx.request.body ?? {});
    if (!result.success) {
      throw httpError(400, "Données invalides", { errors: toFieldErrors(result.error) });
    }
    ctx.request.body = result.data;
    await next();
  };
};

// Valide les paramètres d'URL avec un schéma zod. Le résultat nettoyé (nombres convertis,
// valeurs par défaut appliquées) est placé dans ctx.state.query.
export const validateQuery = (schema) => {
  return async (ctx, next) => {
    const result = schema.safeParse(ctx.query);
    if (!result.success) {
      throw httpError(400, "Paramètres de requête invalides", { errors: toFieldErrors(result.error) });
    }
    ctx.state.query = result.data;
    await next();
  };
};

// En-têtes de sécurité posés sur toutes les réponses, erreurs comprises.
export const securityHeaders = async (ctx, next) => {
  ctx.set({
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
  });
  await next();
};

// Réponse d'erreur au format Problem Details (RFC 9457).
const sendProblem = (ctx, status, detail, extra = {}) => {
  ctx.status = status;
  ctx.type = "application/problem+json";
  ctx.body = {
    type: "about:blank",
    title: STATUS_CODES[status] ?? "Error",
    status,
    detail,
    ...extra,
  };
};

// Gestionnaire d'erreurs unique : toute erreur de l'API sort d'ici, sans trace.
export const errorHandler = async (ctx, next) => {
  try {
    await next();
    // Route inconnue, ou méthode non prévue (le routeur a déjà posé l'en-tête Allow).
    if (ctx.body == null && ctx.status === 404) throw httpError(404, "Ressource introuvable");
    if (ctx.body == null && ctx.status === 405) throw httpError(405, "Méthode non autorisée");
  } catch (err) {
    if (err instanceof mongoose.Error.ValidationError) {
      return sendProblem(ctx, 400, "Données invalides", {
        errors: Object.values(err.errors).map((e) => ({ path: e.path, message: e.message })),
      });
    }
    // Identifiant mal formé : la ressource n'existe pas.
    if (err instanceof mongoose.Error.CastError && err.path === "_id") {
      return sendProblem(ctx, 404, "Ressource introuvable");
    }

    let status = Number(err.status ?? err.statusCode);
    if (!(status >= 400 && status <= 599)) status = 500;
    if (status >= 500) console.error(err);

    if (err.headers) ctx.set(err.headers);
    if (status === 401 && !ctx.response.get("WWW-Authenticate")) {
      ctx.set("WWW-Authenticate", WWW_AUTHENTICATE);
    }

    const detail = status < 500 || err.expose ? err.message : "Erreur interne du serveur";
    sendProblem(ctx, status, detail, {
      ...err.extensions,
      ...(err.errors ? { errors: err.errors } : {}),
    });
  }
};
