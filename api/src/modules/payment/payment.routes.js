import Router from '@koa/router'
import { protectedRoute } from '../../common/auth.middleware.js'
import { validateRequest } from '../../common/middleware.js'
import { PaymentSchema } from './payment.request.js'
import * as controller from './payment.controller.js'

// Pas de préfixe ici : /api/v1 est ajouté par le routeur principal (src/router.js).
export const paymentRouter = new Router()

paymentRouter.post('/bookings/:id/payments', protectedRoute, validateRequest(PaymentSchema), controller.payBooking)
