import Router from '@koa/router'
import { currentUserId, requireAuth } from '../auth/require-auth.js'
import { HttpError } from '../shared/http-error.js'
import { ListTicketsQuerySchema } from './booking.request.js'
import { getUserTicket, listUserTickets } from './ticket.service.js'

export const ticketRouter = new Router()

// Ex. : /users/me/tickets?period=past&page=2
// validateRequest ne lit que le corps : ici ce sont les paramètres d'URL, validés avec le même schéma Zod.
ticketRouter.get('/users/me/tickets', requireAuth, async (ctx) => {
  const result = ListTicketsQuerySchema.safeParse(ctx.query)
  if (!result.success) {
    throw new HttpError(400, 'Requête invalide', 'Paramètres invalides', {
      errors: result.error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })),
    })
  }
  ctx.body = await listUserTickets(currentUserId(ctx), result.data)
})

ticketRouter.get('/users/me/tickets/:id', requireAuth, async (ctx) => {
  ctx.body = await getUserTicket(currentUserId(ctx), ctx.params.id)
})
