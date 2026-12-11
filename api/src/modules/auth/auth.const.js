import { API_PREFIX } from "../../common/constants.js";

export const REFRESH_COOKIE = "refreshToken";

// Le cookie de rafraîchissement n'est envoyé qu'à la route qui l'utilise.
export const REFRESH_COOKIE_PATH = `${API_PREFIX}/access-tokens`;
