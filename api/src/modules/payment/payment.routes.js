import Router from '@koa/router'
import { validateRequest } from '../../middleware.js'
import { currentUserId, requireAuth } from '../auth/require-auth.js'
// Le paiement ne connaît de la réservation que son API publique.
import * as booking from '../booking/booking.api.js'
import { chargeCard } from './card-processor.js'
import { PaymentSchema } from './payment.request.js'

export const paymentRouter = new Router()

// Paie une réservation en attente. Répond 201 avec le paiement dans les deux cas :
// status succeeded (la réservation passe à paid, billets émis) ou refused (elle reste en attente, on peut réessayer).
paymentRouter.post('/bookings/:id/payments', requireAuth, validateRequest(PaymentSchema), async (ctx) => {
  const { billingAddress, card } = ctx.request.body
  const userId = currentUserId(ctx)
  // Avant de débiter : la réservation existe, appartient à l'acheteur, est en attente et dans les délais.
  const payable = await booking.getPayableBooking(userId, ctx.params.id)

  const charge = await chargeCard(card, payable.totalInCents)
  let createdAt = new Date()
  if (charge.approved) {
    const paid = await booking.markPaid(userId, payable.id, {
      billingAddress,
      cardHolder: card.holderName,
      cardLast4: charge.last4,
    })
    createdAt = paid.paidAt
  }

  ctx.status = 201
  ctx.body = {
    bookingId: payable.id,
    status: charge.approved ? 'succeeded' : 'refused',
    amountInCents: payable.totalInCents,
    createdAt,
  }
})
