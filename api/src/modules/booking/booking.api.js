// API publique du module réservation pour les autres modules (le paiement).
// Deviendra un appel HTTP au service réservation au découpage.
export { getPayableBooking, markPaid } from './booking.service.js'
