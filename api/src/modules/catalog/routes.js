import Router from '@koa/router'
import { validateRequest } from '../../middleware.js'
import { protectedRoute, requireRole } from '../auth/auth.middleware.js'
import { createEventSchema, updateEventSchema } from './validator.js'
import * as controller from './controller.js'

// Pas de préfixe ici : /api/v1 est ajouté par le routeur principal (src/router.js).
export const catalogRouter = new Router()

const organizerOnly = [protectedRoute, requireRole('organizer')]

// Public
catalogRouter.get('/events', controller.listEvents)
catalogRouter.get('/events/:id', controller.getEvent)

// Organisateur : connexion -> rôle -> validation du body -> controller
catalogRouter.post('/events', ...organizerOnly, validateRequest(createEventSchema), controller.createEvent)
catalogRouter.patch('/events/:id', ...organizerOnly, validateRequest(updateEventSchema), controller.updateEvent)
catalogRouter.get('/users/me/events', ...organizerOnly, controller.listMyEvents)
catalogRouter.get('/users/me/events/:id', ...organizerOnly, controller.getMyEvent)
