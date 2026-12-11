import { API_PREFIX } from '../../common/constants.js'
import * as service from './booking.service.js'

// POST /events/:id/bookings : garde les places et crée une réservation en attente de paiement.
export const createBooking = async (ctx) => {
  const booking = await service.createBooking(ctx.state.user.id, ctx.params.id, ctx.request.body.quantity)
  ctx.status = 201
  ctx.set('Location', `${API_PREFIX}/bookings/${booking.id}`)
  ctx.body = booking
}

// GET /bookings/:id
export const getBooking = async (ctx) => {
  ctx.body = await service.getBooking(ctx.state.user.id, ctx.params.id)
}

// DELETE /bookings/:id : abandon par l'acheteur, 204 sans corps (cahier des charges, « abandon réussi »).
export const releaseBooking = async (ctx) => {
  await service.releaseBooking(ctx.state.user.id, ctx.params.id)
  ctx.status = 204
}

// GET /users/me/bookings?status=pending&eventId=… : pour reprendre une réservation en cours.
// Les paramètres d'URL ont déjà été validés par validateQuery (booking.routes.js).
export const listMyBookings = async (ctx) => {
  ctx.body = await service.listUserBookings(ctx.state.user.id, ctx.state.query)
}
