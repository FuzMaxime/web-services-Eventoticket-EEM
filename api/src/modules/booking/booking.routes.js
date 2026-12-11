import Router from '@koa/router'
import { validateRequest } from '../../middleware.js'
import { currentUserId, requireAuth } from '../auth/require-auth.js'
import { HttpError } from '../shared/http-error.js'
import { CreateBookingSchema, ListBookingsQuerySchema } from './booking.request.js'
import { createBooking, getBooking, listUserBookings, releaseBooking } from './booking.service.js'

export const bookingRouter = new Router()

// Garde les places et crée une réservation en attente de paiement.
bookingRouter.post('/events/:id/bookings', requireAuth, validateRequest(CreateBookingSchema), async (ctx) => {
  const booking = await createBooking(currentUserId(ctx), ctx.params.id, ctx.request.body.quantity)
  ctx.status = 201
  ctx.set('Location', `/api/v1/bookings/${booking.id}`)
  ctx.body = booking
})

bookingRouter.get('/bookings/:id', requireAuth, async (ctx) => {
  ctx.body = await getBooking(currentUserId(ctx), ctx.params.id)
})

// Abandon par l'acheteur : 204 sans corps (cahier des charges, « abandon réussi »).
bookingRouter.delete('/bookings/:id', requireAuth, async (ctx) => {
  await releaseBooking(currentUserId(ctx), ctx.params.id)
  ctx.status = 204
})

// Ex. : /users/me/bookings?status=pending&eventId=… pour reprendre une réservation en cours.
// validateRequest ne lit que le corps : ici ce sont les paramètres d'URL, validés avec le même schéma Zod.
bookingRouter.get('/users/me/bookings', requireAuth, async (ctx) => {
  const result = ListBookingsQuerySchema.safeParse(ctx.query)
  if (!result.success) {
    throw new HttpError(400, 'Requête invalide', 'Paramètres invalides', {
      errors: result.error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })),
    })
  }
  ctx.body = await listUserBookings(currentUserId(ctx), result.data)
})
