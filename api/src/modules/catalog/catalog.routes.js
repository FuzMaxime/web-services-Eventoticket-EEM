import Router from '@koa/router'
import { protectedRoute, requireRole } from '../../common/auth.middleware.js'
import { validateQuery, validateRequest } from '../../common/middleware.js'
import { createEventSchema, listEventsQuerySchema, myEventsQuerySchema, updateEventSchema } from './catalog.request.js'
import { readImageBody } from './catalog.image.js'
import * as controller from './catalog.controller.js'

// Pas de préfixe ici : /api/v1 est ajouté par le routeur principal (src/router.js).
export const catalogRouter = new Router()

const organizerOnly = [protectedRoute, requireRole('organizer')]

// Public
catalogRouter.get('/events', validateQuery(listEventsQuerySchema), controller.listEvents)
catalogRouter.get('/events/:id', controller.getEvent)
catalogRouter.get('/events/:id/image', controller.getEventImage)

// Organisateur : connexion -> rôle -> validation -> controller
catalogRouter.post('/events', ...organizerOnly, validateRequest(createEventSchema), controller.createEvent)
catalogRouter.patch('/events/:id', ...organizerOnly, validateRequest(updateEventSchema), controller.updateEvent)
catalogRouter.put('/events/:id/image', ...organizerOnly, readImageBody, controller.putEventImage)
catalogRouter.get('/users/me/events', ...organizerOnly, validateQuery(myEventsQuerySchema), controller.listMyEvents)
catalogRouter.get('/users/me/events/:id', ...organizerOnly, controller.getMyEvent)
