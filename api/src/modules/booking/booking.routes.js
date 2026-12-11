import Router from '@koa/router'
import { protectedRoute } from '../../common/auth.middleware.js'
import { validateQuery, validateRequest } from '../../common/middleware.js'
import { CreateBookingSchema, ListBookingsQuerySchema } from './booking.request.js'
import * as controller from './booking.controller.js'

// Pas de préfixe ici : /api/v1 est ajouté par le routeur principal (src/router.js).
export const bookingRouter = new Router()

bookingRouter.post('/events/:id/bookings', protectedRoute, validateRequest(CreateBookingSchema), controller.createBooking)
bookingRouter.get('/bookings/:id', protectedRoute, controller.getBooking)
bookingRouter.delete('/bookings/:id', protectedRoute, controller.releaseBooking)
bookingRouter.get('/users/me/bookings', protectedRoute, validateQuery(ListBookingsQuerySchema), controller.listMyBookings)
