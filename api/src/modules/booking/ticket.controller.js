import * as service from './ticket.service.js'

// GET /users/me/tickets?period=past&page=2
// Les paramètres d'URL ont déjà été validés par validateQuery (ticket.routes.js).
export const listMyTickets = async (ctx) => {
  ctx.body = await service.listUserTickets(ctx.state.user.id, ctx.state.query)
}

// GET /users/me/tickets/:id
export const getMyTicket = async (ctx) => {
  ctx.body = await service.getUserTicket(ctx.state.user.id, ctx.params.id)
}
