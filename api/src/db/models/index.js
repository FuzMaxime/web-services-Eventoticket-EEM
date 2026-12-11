// Tous les modèles Mongoose de l'application, au même endroit.
// Les repositories (db/repositories) importent depuis ce fichier : il garantit que chaque modèle
// est enregistré avant d'être utilisé par un populate().
export { User, ROLES } from './user.model.js'
export { Event, CATEGORIES, EVENT_STATUSES } from './event.model.js'
export { EventImage, IMAGE_TYPES } from './event-image.model.js'
export { Booking, BOOKING_STATUSES } from './booking.model.js'
export { Ticket, generateTicketCode } from './ticket.model.js'
