import { httpError } from '../../common/errors.js'
import { isObjectId } from '../../common/object-id.js'
import * as eventRepository from '../../db/repositories/event.repository.js'

// Compare deux valeurs (dates, adresses) via leur version JSON.
function isSameValue(a, b) {
  return JSON.stringify(a) === JSON.stringify(b)
}

export const createEvent = (userId, eventData) =>
  eventRepository.create({
    ...eventData,
    organizer: userId,
    status: 'draft',
    seatsTaken: 0,
  })

const getOwnedEvent = async (userId, eventId) => {
  const event = isObjectId(eventId) ? await eventRepository.findOwnedById(userId, eventId) : null
  if (!event) throw httpError(404, 'Événement introuvable')
  return event
}

export const getEventById = async (eventId) => {
  const event = isObjectId(eventId) ? await eventRepository.findPublishedById(eventId) : null
  if (!event) throw httpError(404, 'Événement introuvable')
  return event
}

export const getEvents = (city, category, page, limit) =>
  eventRepository.listPublished({ city, category, page, limit })

export const getOrganizerEvents = (userId, page, limit) =>
  eventRepository.listByOrganizer(userId, page, limit)

export const getOrganizerEventById = (userId, eventId) => getOwnedEvent(userId, eventId)

// Les règles qui dépendent du moment (date de début future à la publication, champs figés
// une fois publié, événement passé) sont vérifiées ici, pas dans le schéma Mongoose :
// le schéma doit pouvoir enregistrer des événements passés.
export const updateEvent = async (userId, eventId, updateData, publish = false) => {
  const event = await getOwnedEvent(userId, eventId)

  if (event.endDate <= new Date()) {
    throw httpError(409, 'Impossible de modifier un événement passé')
  }

  if (event.status === 'published') {
    for (const field of ['venue', 'address', 'startDate', 'endDate']) {
      if (updateData[field] !== undefined && !isSameValue(updateData[field], event[field])) {
        throw httpError(409, `Impossible de modifier le champ ${field} d'un événement publié`)
      }
    }
  }

  const startDate = updateData.startDate ?? event.startDate
  const endDate = updateData.endDate ?? event.endDate
  if (endDate <= startDate) {
    throw httpError(400, 'La date de fin doit être après la date de début')
  }

  if (publish && event.status === 'draft') {
    if (startDate <= new Date()) {
      throw httpError(409, 'Impossible de publier un événement dont la date de début est passée')
    }
    updateData.status = 'published'
    updateData.publishedAt = new Date()
  }

  const updatedEvent = await eventRepository.updateOwned(
    { eventId, userId, status: event.status, newCapacity: updateData.capacity },
    updateData,
  )
  if (!updatedEvent) {
    throw httpError(409, 'Impossible de modifier l’événement : capacité inférieure aux places déjà prises')
  }

  return updatedEvent
}

// Envoi ou remplacement de l'image : réservé au propriétaire, refusé pour un événement passé.
export const setEventImage = async (userId, eventId, image) => {
  const event = await getOwnedEvent(userId, eventId)
  if (event.endDate <= new Date()) {
    throw httpError(409, 'Impossible de modifier un événement passé')
  }

  const updatedEvent = await eventRepository.saveImage({ eventId, userId }, image)
  if (!updatedEvent) throw httpError(404, 'Événement introuvable')
  return updatedEvent
}

// Image d'un événement publié (un brouillon ou un événement sans image répond 404).
export const getEventImage = async (eventId) => {
  const image = isObjectId(eventId) ? await eventRepository.findPublishedImage(eventId) : null
  if (!image) throw httpError(404, 'Image introuvable')
  return image
}
