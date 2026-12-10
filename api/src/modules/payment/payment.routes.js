import Router from '@koa/router'
import { validateRequest } from '../../middleware.js'
import { currentUserId, requireAuth } from '../auth/require-auth.js'
// Le paiement ne connaît de la réservation que son API publique.
import * as booking from '../booking/booking.api.js'
import { HttpError } from '../shared/http-error.js'
import { chargeCard } from './card-processor.js'
import { PaymentSchema } from './payment.request.js'

export const paymentRouter = new Router()

// Paie une réservation en attente : 201 et la réservation payée (billets émis),
// 402 si la carte est refusée (la réservation reste en attente, on peut réessayer).
paymentRouter.post('/bookings/:id/payments', requireAuth, validateRequest(PaymentSchema), async (ctx) => {
  const { billingAddress, card } = ctx.request.body
  const userId = currentUserId(ctx)
  // Avant de débiter : la réservation existe, appartient à l'acheteur, est en attente et dans les délais.
  const payable = await booking.getPayableBooking(userId, ctx.params.id)

  const charge = await chargeCard(card, payable.totalInCents)
  if (!charge.approved) {
    throw new HttpError(402, 'Paiement refusé', 'La carte a été refusée. Vos places restent réservées : vous pouvez réessayer.')
  }

  ctx.status = 201
  ctx.body = await booking.markPaid(userId, payable.id, {
    billingAddress,
    cardHolder: card.holderName,
    cardLast4: charge.last4,
  })
})
