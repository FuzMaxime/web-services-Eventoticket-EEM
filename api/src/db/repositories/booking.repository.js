import { Booking } from '../models/index.js'
import * as eventRepository from './event.repository.js'

export const create = (data) => Booking.create(data)

export const findPendingId = (userId, eventId) =>
  Booking.findOne({ user: userId, event: eventId, status: 'pending' }, '_id').lean()

// Seul l'acheteur voit sa réservation.
export const findOwned = (userId, bookingId) => Booking.findOne({ _id: bookingId, user: userId }).lean()

export const findOwnedStatus = (userId, bookingId) =>
  Booking.findOne({ _id: bookingId, user: userId }, 'status').lean()

export const findPendingOwned = (userId, bookingId) =>
  Booking.findOne({ _id: bookingId, user: userId, status: 'pending' }).lean()

export async function listByUser(userId, { status, eventId, page, limit }) {
  const filter = { user: userId }
  if (status) filter.status = status
  if (eventId) filter.event = eventId

  const [bookings, total] = await Promise.all([
    Booking.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Booking.countDocuments(filter),
  ])
  return { bookings, total }
}

// Passe une réservation encore en attente à `status` (released ou expired) et rend ses places.
// Le changement de statut est atomique : deux appels simultanés ne rendent les places qu'une fois.
export async function closePending(filter, status) {
  const booking = await Booking.findOneAndUpdate(
    { ...filter, status: 'pending' },
    { $set: { status } },
    { returnDocument: 'after' },
  )
  if (booking) await eventRepository.releaseSeats(String(booking.event), booking.quantity)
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

// Passe la réservation à paid. La condition sur status et expiresAt rend le changement atomique
// face à l'expiration : une réservation ne peut pas être à la fois payée et expirée.
// Renvoie null si la réservation n'est plus payable.
export function markPaid(userId, bookingId, { billingAddress, cardHolder, cardLast4 }, now = new Date()) {
  return Booking.findOneAndUpdate(
    { _id: bookingId, user: userId, status: 'pending', expiresAt: { $gt: now } },
    { $set: { status: 'paid', paidAt: now, billingAddress, cardHolder, cardLast4 } },
    { returnDocument: 'after', runValidators: true },
  ).lean()
}
