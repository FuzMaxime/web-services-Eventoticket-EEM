import { Ticket } from '../models/index.js'

export const findByUser = (userId) => Ticket.find({ user: userId }).lean()

// Seul l'acheteur voit son billet.
export const findOwned = (userId, ticketId) => Ticket.findOne({ _id: ticketId, user: userId }).lean()

// Émet un billet par place de la réservation.
export const createForBooking = (booking, holder) =>
  Ticket.insertMany(
    Array.from({ length: booking.quantity }, () => ({
      booking: booking._id,
      event: booking.event,
      user: booking.user,
      holder: { firstName: holder.firstName, lastName: holder.lastName },
    })),
  )
