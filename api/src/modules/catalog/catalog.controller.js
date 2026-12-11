import { API_PREFIX } from '../../common/constants.js'
import { toPage } from '../../common/pagination.js'
import * as service from './catalog.service.js'
import { toEventModel, toPublicEventDto, toOrganizerEventDto } from './catalog.dto.js'

// Les paramètres d'URL ont déjà été validés par validateQuery (catalog.routes.js) : ils sont dans ctx.state.query.

// GET /events
export const listEvents = async (ctx) => {
  const { page, limit, city, category } = ctx.state.query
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

  ctx.set('Location', `${API_PREFIX}/users/me/events/${event._id}`)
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
  const { page, limit } = ctx.state.query
  const { events, total } = await service.getOrganizerEvents(ctx.state.user.id, page, limit)
  ctx.ok(toPage(events.map(toOrganizerEventDto), total, page, limit))
}

// GET /users/me/events/:id
export const getMyEvent = async (ctx) => {
  const event = await service.getOrganizerEventById(ctx.state.user.id, ctx.params.id)
  ctx.ok(toOrganizerEventDto(event))
}

// PUT /events/:id/image (corps lu et vérifié par readImageBody)
export const putEventImage = async (ctx) => {
  const event = await service.setEventImage(ctx.state.user.id, ctx.params.id, ctx.state.image)
  ctx.ok(toOrganizerEventDto(event))
}

// GET /events/:id/image
export const getEventImage = async (ctx) => {
  const image = await service.getEventImage(ctx.params.id)
  ctx.type = image.contentType
  ctx.set('Cache-Control', 'public, max-age=86400') // imageUrl change à chaque nouvel envoi (?v=…)
  ctx.lastModified = image.updatedAt
  ctx.body = Buffer.from(image.data)
}
