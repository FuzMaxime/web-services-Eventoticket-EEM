import * as service from './payment.service.js'

// POST /bookings/:id/payments : 201 avec le paiement, qu'il soit accepté ou refusé.
export const payBooking = async (ctx) => {
  ctx.status = 201
  ctx.body = await service.payBooking(ctx.state.user.id, ctx.params.id, ctx.request.body)
}
