import Router from '@koa/router'
import { protectedRoute } from '../../common/auth.middleware.js'
import { validateQuery } from '../../common/middleware.js'
import { ListTicketsQuerySchema } from './booking.request.js'
import * as controller from './ticket.controller.js'

// Pas de préfixe ici : /api/v1 est ajouté par le routeur principal (src/router.js).
export const ticketRouter = new Router()

ticketRouter.get('/users/me/tickets', protectedRoute, validateQuery(ListTicketsQuerySchema), controller.listMyTickets)
ticketRouter.get('/users/me/tickets/:id', protectedRoute, controller.getMyTicket)
