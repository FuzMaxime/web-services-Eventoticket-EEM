import { httpError } from '../../common/errors.js'
import { isObjectId } from '../../common/object-id.js'
import * as bookingRepository from '../../db/repositories/booking.repository.js'
import * as ticketRepository from '../../db/repositories/ticket.repository.js'
import * as userRepository from '../../db/repositories/user.repository.js'
import { chargeCard } from './card-processor.js'

// Erreur à renvoyer pour une réservation qu'on ne peut pas (ou plus) payer.
async function notPayable(userId, bookingId) {
  const booking = await bookingRepository.findOwnedStatus(userId, bookingId)
  if (!booking) return httpError(404, 'Réservation introuvable')
  const reasons = {
    paid: 'La réservation est déjà payée',
    released: 'La réservation a été abandonnée',
    expired: 'Le délai de paiement est dépassé, les places ont été rendues',
  }
  return httpError(409, reasons[booking.status] ?? 'La réservation ne peut pas être payée', {
    extensions: { bookingStatus: booking.status },
  })
}

// « Alex Durand » → { firstName: 'Alex', lastName: 'Durand' }.
function splitName(fullName) {
  const [firstName, ...rest] = fullName.trim().split(/\s+/)
  return { firstName, lastName: rest.join(' ') || firstName }
}

// Paie une réservation en attente. Renvoie le paiement dans les deux cas :
// status succeeded (la réservation passe à paid, billets émis) ou refused (elle reste en attente, on peut réessayer).
export async function payBooking(userId, bookingId, { billingAddress, card }) {
  if (!isObjectId(bookingId)) throw httpError(404, 'Réservation introuvable')

  // Avant de débiter : la réservation existe, appartient à l'acheteur, est en attente et dans les délais.
  await bookingRepository.expireOverdue({ _id: bookingId, user: userId })
  const booking = await bookingRepository.findPendingOwned(userId, bookingId)
  if (!booking) throw await notPayable(userId, bookingId)

  const charge = await chargeCard(card, booking.totalCents)
  let createdAt = new Date()

  if (charge.approved) {
    const paid = await bookingRepository.markPaid(userId, bookingId, {
      billingAddress,
      cardHolder: card.holderName,
      cardLast4: charge.last4,
    })
    // Le délai a pu expirer pendant le débit.
    if (!paid) throw await notPayable(userId, bookingId)

    // Le titulaire du billet est l'acheteur ; à défaut, le nom porté sur la carte.
    const holder = (await userRepository.findName(userId)) ?? splitName(card.holderName)
    await ticketRepository.createForBooking(paid, holder)
    createdAt = paid.paidAt
  }

  return {
    bookingId: String(booking._id),
    status: charge.approved ? 'succeeded' : 'refused',
    amountInCents: booking.totalCents,
    createdAt,
  }
}
