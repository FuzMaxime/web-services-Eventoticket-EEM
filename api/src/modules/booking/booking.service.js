import { config } from '../../common/config.js'
import { httpError } from '../../common/errors.js'
import { isObjectId } from '../../common/object-id.js'
import { toPage } from '../../common/pagination.js'
import * as bookingRepository from '../../db/repositories/booking.repository.js'
import * as eventRepository from '../../db/repositories/event.repository.js'

function assertId(id, what) {
  if (!isObjectId(id)) throw httpError(404, `${what} introuvable`)
}

// Format de l'annexe C : la réservation et le résumé de son événement.
function toBookingDto(booking, event) {
  return {
    id: String(booking._id),
    event: event ?? { id: String(booking.event) },
    quantity: booking.quantity,
    unitPriceInCents: booking.unitPriceCents,
    totalInCents: booking.totalCents,
    status: booking.status,
    billingAddress: booking.billingAddress
      ? { street: booking.billingAddress.street, postalCode: booking.billingAddress.postalCode, city: booking.billingAddress.city }
      : null,
    createdAt: booking.createdAt,
    expiresAt: booking.expiresAt,
  }
}

async function toBookingDtos(bookings) {
  const events = await eventRepository.findSummaries(bookings.map((booking) => booking.event))
  return bookings.map((booking) => toBookingDto(booking, events.get(String(booking.event))))
}

const toOneDto = async (booking) => (await toBookingDtos([booking]))[0]

export async function createBooking(userId, eventId, quantity) {
  assertId(eventId, 'Événement')

  // Une réservation dont le délai est passé mais que le planificateur n'a pas encore traitée
  // ne doit pas bloquer une nouvelle demande.
  await bookingRepository.expireOverdue({ user: userId, event: eventId })

  const existing = await bookingRepository.findPendingId(userId, eventId)
  if (existing) {
    throw httpError(409, 'Vous avez déjà une réservation en attente pour cet événement', {
      extensions: { bookingId: String(existing._id) },
    })
  }

  const now = new Date()
  const hold = await eventRepository.holdSeats(eventId, quantity, now)
  if (!hold.ok) {
    if (hold.reason === 'not_found') throw httpError(404, 'Événement introuvable')
    if (hold.reason === 'not_bookable') throw httpError(409, "L'événement est terminé")
    throw httpError(409, `Il ne reste que ${hold.availableSeats} place(s) pour cet événement`, {
      extensions: { availableSeats: hold.availableSeats },
    })
  }

  try {
    // Prix renvoyé par holdSeats (lu dans l'opération qui garde les places), figé dans la réservation.
    const booking = await bookingRepository.create({
      user: userId,
      event: eventId,
      quantity,
      unitPriceCents: hold.priceCents,
      totalCents: hold.priceCents * quantity,
      status: 'pending',
      expiresAt: new Date(now.getTime() + config.bookingTtlSeconds * 1000),
    })
    return toOneDto(booking)
  } catch (error) {
    // Pas de transaction possible entre deux collections gérées séparément : on rend les places.
    await eventRepository.releaseSeats(eventId, quantity)
    // Index unique partiel : une autre demande du même acheteur est passée entre-temps.
    if (error.code === 11000) {
      throw httpError(409, 'Vous avez déjà une réservation en attente pour cet événement')
    }
    throw error
  }
}

// Seul l'acheteur voit sa réservation : pour les autres, elle n'existe pas (404).
export async function getBooking(userId, bookingId) {
  assertId(bookingId, 'Réservation')
  await bookingRepository.expireOverdue({ _id: bookingId, user: userId })
  const booking = await bookingRepository.findOwned(userId, bookingId)
  if (!booking) throw httpError(404, 'Réservation introuvable')
  return toOneDto(booking)
}

// Abandon par l'acheteur : la réservation passe à released et les places sont rendues.
export async function releaseBooking(userId, bookingId) {
  assertId(bookingId, 'Réservation')
  await bookingRepository.expireOverdue({ _id: bookingId, user: userId })

  const released = await bookingRepository.closePending({ _id: bookingId, user: userId }, 'released')
  if (released) return toOneDto(released)

  const booking = await bookingRepository.findOwnedStatus(userId, bookingId)
  if (!booking) throw httpError(404, 'Réservation introuvable')
  throw httpError(409, `La réservation ne peut plus être annulée (statut : ${booking.status})`, {
    extensions: { bookingStatus: booking.status },
  })
}

export async function listUserBookings(userId, { status, eventId, page, limit }) {
  // Pour que le filtre status=pending ne renvoie pas de réservation dont le délai est passé.
  await bookingRepository.expireOverdue({ user: userId })

  const { bookings, total } = await bookingRepository.listByUser(userId, { status, eventId, page, limit })
  return toPage(await toBookingDtos(bookings), total, page, limit)
}

// Expire les réservations en attente dont le délai est dépassé (appelé par le planificateur).
export const expireOverdue = () => bookingRepository.expireOverdue()
