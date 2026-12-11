import { config } from '../../config.js'
// Le module réservation ne connaît des autres modules que leur API publique, jamais leurs modèles.
import * as auth from '../auth/auth.api.js'
import * as catalog from '../catalog/catalog.api.js'
import { conflict, notFound } from '../shared/http-error.js'
import { Booking } from './booking.model.js'
import { Ticket } from './ticket.model.js'

const OBJECT_ID = /^[a-f\d]{24}$/i

function assertId(id, what) {
  if (!OBJECT_ID.test(id)) throw notFound(`${what} introuvable`)
}

// Passe une réservation encore en attente à `status` (released ou expired) et rend ses places.
// Le changement de statut est atomique : deux appels simultanés ne rendent les places qu'une fois.
async function closePending(filter, status) {
  const booking = await Booking.findOneAndUpdate(
    { ...filter, status: 'pending' },
    { $set: { status } },
    { returnDocument: 'after' },
  )
  if (booking) await catalog.releaseSeats(String(booking.event), booking.quantity)
  return booking
}

// Expire les réservations en attente dont le délai est dépassé. Renvoie leur nombre.
export async function expireOverdue(filter = {}) {
  const now = new Date()
  const overdue = await Booking.find({ ...filter, status: 'pending', expiresAt: { $lte: now } }, '_id').lean()
  let count = 0
  for (const { _id } of overdue) {
    if (await closePending({ _id, expiresAt: { $lte: now } }, 'expired')) count++
  }
  return count
}

// Format de l'annexe C : la réservation et le résumé de son événement, fourni par le catalogue.
function toBookingDto(booking, event) {
  const dto = {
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
  return dto
}

async function toBookingDtos(bookings) {
  const events = await catalog.getEventSummaries(bookings.map((booking) => booking.event))
  return bookings.map((booking) => toBookingDto(booking, events.get(String(booking.event))))
}

const toOneDto = async (booking) => (await toBookingDtos([booking]))[0]

export async function createBooking(userId, eventId, quantity) {
  assertId(eventId, 'Événement')

  // Une réservation dont le délai est passé mais que le planificateur n'a pas encore traitée
  // ne doit pas bloquer une nouvelle demande.
  await expireOverdue({ user: userId, event: eventId })

  const existing = await Booking.findOne({ user: userId, event: eventId, status: 'pending' }, '_id').lean()
  if (existing) {
    throw conflict('Vous avez déjà une réservation en attente pour cet événement', { bookingId: String(existing._id) })
  }

  const now = new Date()
  const hold = await catalog.holdSeats(eventId, quantity, now)
  if (!hold.ok) {
    if (hold.reason === 'not_found') throw notFound('Événement introuvable')
    if (hold.reason === 'not_bookable') throw conflict("L'événement a déjà commencé ou est terminé")
    throw conflict(`Il ne reste que ${hold.availableSeats} place(s) pour cet événement`, {
      availableSeats: hold.availableSeats,
    })
  }

  try {
    // Prix renvoyé par holdSeats (lu dans l'opération qui garde les places), figé dans la réservation.
    const booking = await Booking.create({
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
    // Pas de transaction possible entre deux modules (bientôt deux services) : on rend les places.
    await catalog.releaseSeats(eventId, quantity)
    // Index unique partiel : une autre demande du même acheteur est passée entre-temps.
    if (error.code === 11000) {
      throw conflict('Vous avez déjà une réservation en attente pour cet événement')
    }
    throw error
  }
}

// Seul l'acheteur voit sa réservation : pour les autres, elle n'existe pas (404).
export async function getBooking(userId, bookingId) {
  assertId(bookingId, 'Réservation')
  await expireOverdue({ _id: bookingId, user: userId })
  const booking = await Booking.findOne({ _id: bookingId, user: userId }).lean()
  if (!booking) throw notFound('Réservation introuvable')
  return toOneDto(booking)
}

// Abandon par l'acheteur : la réservation passe à released et les places sont rendues.
export async function releaseBooking(userId, bookingId) {
  assertId(bookingId, 'Réservation')
  await expireOverdue({ _id: bookingId, user: userId })

  const released = await closePending({ _id: bookingId, user: userId }, 'released')
  if (released) return toOneDto(released)

  const booking = await Booking.findOne({ _id: bookingId, user: userId }, 'status').lean()
  if (!booking) throw notFound('Réservation introuvable')
  throw conflict(`La réservation ne peut plus être annulée (statut : ${booking.status})`, {
    bookingStatus: booking.status,
  })
}

export async function listUserBookings(userId, { status, eventId, page, limit }) {
  // Pour que le filtre status=pending ne renvoie pas de réservation dont le délai est passé.
  await expireOverdue({ user: userId })

  const filter = { user: userId }
  if (status) filter.status = status
  if (eventId) filter.event = eventId

  const [bookings, total] = await Promise.all([
    Booking.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Booking.countDocuments(filter),
  ])
  return {
    data: await toBookingDtos(bookings),
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  }
}

// Message commun : une réservation qu'on ne peut plus payer.
async function notPayable(userId, bookingId) {
  const booking = await Booking.findOne({ _id: bookingId, user: userId }, 'status').lean()
  if (!booking) return notFound('Réservation introuvable')
  const reasons = {
    paid: 'La réservation est déjà payée',
    released: 'La réservation a été abandonnée',
    expired: 'Le délai de paiement est dépassé, les places ont été rendues',
  }
  return conflict(reasons[booking.status] ?? 'La réservation ne peut pas être payée', { bookingStatus: booking.status })
}

// Vérifie, avant de débiter la carte, que la réservation est en attente et dans les délais.
export async function getPayableBooking(userId, bookingId) {
  assertId(bookingId, 'Réservation')
  await expireOverdue({ _id: bookingId, user: userId })
  const booking = await Booking.findOne({ _id: bookingId, user: userId, status: 'pending' }).lean()
  if (!booking) throw await notPayable(userId, bookingId)
  return { id: String(booking._id), totalInCents: booking.totalCents }
}

// « Alex Durand » → { firstName: 'Alex', lastName: 'Durand' }.
function splitName(fullName) {
  const [firstName, ...rest] = fullName.trim().split(/\s+/)
  return { firstName, lastName: rest.join(' ') || firstName }
}

// Enregistre un paiement accepté et émet un billet par place.
// La condition sur status et expiresAt rend le passage à paid atomique face à l'expiration :
// une réservation ne peut pas être à la fois payée et expirée.
export async function markPaid(userId, bookingId, { billingAddress, cardHolder, cardLast4 }) {
  assertId(bookingId, 'Réservation')
  const now = new Date()
  const booking = await Booking.findOneAndUpdate(
    { _id: bookingId, user: userId, status: 'pending', expiresAt: { $gt: now } },
    { $set: { status: 'paid', paidAt: now, billingAddress, cardHolder, cardLast4 } },
    { returnDocument: 'after', runValidators: true },
  ).lean()
  if (!booking) throw await notPayable(userId, bookingId)

  // Le titulaire du billet est l'acheteur ; à défaut, le nom porté sur la carte.
  const holder = (await auth.getUserName(userId)) ?? splitName(cardHolder)
  await Ticket.insertMany(
    Array.from({ length: booking.quantity }, () => ({
      booking: booking._id,
      event: booking.event,
      user: booking.user,
      holder: { firstName: holder.firstName, lastName: holder.lastName },
    })),
  )
  return { ...(await toOneDto(booking)), paidAt: booking.paidAt }
}
