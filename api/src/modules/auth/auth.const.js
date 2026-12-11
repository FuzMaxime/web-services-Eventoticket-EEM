export const API_PREFIX = "/api/v1";

export const ACCESS_TOKEN_DURATION_S = 60 * 15; // 15 min
export const REFRESH_TOKEN_DURATION_S = 60 * 60 * 24 * 7; // 7 jours

export const REFRESH_COOKIE = "refreshToken";

// Valeur du claim "typ" : empêche d'utiliser un jeton à la place de l'autre.
export const TOKEN_TYPE_ACCESS = "access";
export const TOKEN_TYPE_REFRESH = "refresh";

export const WWW_AUTHENTICATE = 'Bearer realm="eventoticket"';
