import { expireOverdue } from './booking.service.js'

// Appelée toutes les 30 secondes par src/scheduler.js : les places d'une réservation
// expirée redeviennent disponibles dans la minute, même si l'acheteur a quitté le site.
export async function expirePendingBookings() {
  return expireOverdue()
}
