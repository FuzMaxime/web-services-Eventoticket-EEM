import * as service from './service.js'
import { toEventModel, toPublicEventDto, toOrganizerEventDto } from './dto.js'
import { listEventsQuerySchema, myEventsQuerySchema } from './validator.js'
import { httpError } from '../../errors.js'

// Valide les paramètres d'URL, avec le même format d'erreur que validateRequest.
function parseQuery(schema, query) {
  const result = schema.safeParse(query)
  if (!result.success) {
    throw httpError(400, 'Paramètres de requête invalides', {
      errors: result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    })
  }
  return result.data
}

// Format imposé pour toutes les listes : { data, meta }.
function toPage(items, total, page, limit) {
  return {
    data: items,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  }
}

// GET /events
export const listEvents = async (ctx) => {
  const { page, limit, city, category } = parseQuery(listEventsQuerySchema, ctx.query)
  const { events, total } = await service.getEvents(city, category, page, limit)
  ctx.ok(toPage(events.map(toPublicEventDto), total, page, limit))
}

// GET /events/:id
export const getEvent = async (ctx) => {
  const event = await service.getEventById(ctx.params.id)
  ctx.ok(toPublicEventDto(event))
}

// POST /events
export const createEvent = async (ctx) => {
  const data = toEventModel(ctx.request.body)
  const event = await service.createEvent(ctx.state.user.id, data)

  ctx.set('Location', `/api/v1/users/me/events/${event._id}`)
  ctx.created(toOrganizerEventDto(event))
}

// PATCH /events/:id
export const updateEvent = async (ctx) => {
  const { status, ...fields } = ctx.request.body
  const publish = status === 'published'

  const event = await service.updateEvent(ctx.state.user.id, ctx.params.id, toEventModel(fields), publish)
  ctx.ok(toOrganizerEventDto(event))
}

// GET /users/me/events
export const listMyEvents = async (ctx) => {
  const { page, limit } = parseQuery(myEventsQuerySchema, ctx.query)
  const { events, total } = await service.getOrganizerEvents(ctx.state.user.id, page, limit)
  ctx.ok(toPage(events.map(toOrganizerEventDto), total, page, limit))
}

// GET /users/me/events/:id
export const getMyEvent = async (ctx) => {
  const event = await service.getOrganizerEventById(ctx.state.user.id, ctx.params.id)
  ctx.ok(toOrganizerEventDto(event))
}
