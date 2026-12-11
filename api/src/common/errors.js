// Erreur HTTP lisible par le gestionnaire d'erreurs global (src/middleware.js).
// - headers : en-têtes à ajouter à la réponse (ex. Retry-After, WWW-Authenticate)
// - errors  : détail par champ pour les erreurs de validation (400)
// - extensions : membres supplémentaires du Problem Details (ex. { bookingId } sur un 409)
export const httpError = (status, message, { headers, errors, extensions } = {}) =>
  Object.assign(new Error(message), { status, expose: true, headers, errors, extensions })
