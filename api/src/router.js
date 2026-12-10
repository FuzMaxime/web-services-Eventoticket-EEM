import Router from '@koa/router'
import { isDbConnected } from './db.js'
import { bookingRouter } from './modules/booking/booking.routes.js'
import { paymentRouter } from './modules/payment/payment.routes.js'

export const router = new Router({ prefix: '/api/v1' })

router.get('/health', (ctx) => {
  ctx.status = isDbConnected() ? 200 : 503
  ctx.body = { status: isDbConnected() ? 'ok' : 'unavailable' }
})

// Branchez ici les routes de vos modules.
router.use(bookingRouter.routes(), bookingRouter.allowedMethods())
router.use(paymentRouter.routes(), paymentRouter.allowedMethods())
