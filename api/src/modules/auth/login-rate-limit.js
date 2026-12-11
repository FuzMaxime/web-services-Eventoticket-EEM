import { httpError } from "../../common/errors.js";

const WINDOW_MS = 60_000;
const MAX_FAILURES = 5;

// Échecs récents par couple "adresse IP | e-mail" (en mémoire : suffisant pour un seul serveur).
const failures = new Map();

const recentFailures = (key, now) => {
  const recent = (failures.get(key) ?? []).filter((time) => now - time < WINDOW_MS);
  if (recent.length > 0) failures.set(key, recent);
  else failures.delete(key);
  return recent;
};

// Purge périodique : une clé inutilisée ne doit pas rester en mémoire.
setInterval(() => {
  const now = Date.now();
  for (const key of failures.keys()) recentFailures(key, now);
}, WINDOW_MS).unref();

// À placer après validateRequest(LoginSchema) : l'e-mail est alors normalisé.
// Après 5 échecs en une minute pour une même adresse IP et un même e-mail : 429.
export const loginRateLimit = async (ctx, next) => {
  const key = `${ctx.ip}|${ctx.request.body.email}`;
  const now = Date.now();
  const recent = recentFailures(key, now);

  if (recent.length >= MAX_FAILURES) {
    const retryAfter = Math.max(1, Math.ceil((recent[0] + WINDOW_MS - now) / 1000));
    throw httpError(429, "Trop de tentatives de connexion, réessayez plus tard", {
      headers: { "Retry-After": String(retryAfter) },
    });
  }

  try {
    await next();
  } catch (err) {
    if (err.status === 401) failures.set(key, [...recent, now]);
    throw err;
  }
  failures.delete(key);
};
