import { Event, EventImage } from '../models/index.js'

// L'organisateur est joint pour afficher le nom de son organisation.
const withOrganizer = (query) => query.populate('organizer', 'organizationName')

// Échappe les caractères spéciaux pour utiliser un texte dans une RegExp.
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export async function create(data) {
  const event = await Event.create(data)
  return event.populate('organizer', 'organizationName')
}

export const findPublishedById = (id) => withOrganizer(Event.findOne({ _id: id, status: 'published' }))

export const findOwnedById = (userId, id) => withOrganizer(Event.findOne({ _id: id, organizer: userId }))

// Événements publiés et pas encore terminés, du plus proche au plus lointain.
export async function listPublished({ city, category, page, limit, now = new Date() }) {
  const query = { status: 'published', endDate: { $gt: now } }
  if (city) query['address.city'] = new RegExp(`^${escapeRegex(city)}$`, 'i') // insensible à la casse
  if (category) query.category = category

  const [events, total] = await Promise.all([
    withOrganizer(Event.find(query).sort({ startDate: 1, _id: 1 }).skip((page - 1) * limit).limit(limit)),
    Event.countDocuments(query),
  ])
  return { events, total }
}

export async function listByOrganizer(userId, page, limit) {
  const query = { organizer: userId }
  const [events, total] = await Promise.all([
    withOrganizer(Event.find(query).sort({ startDate: 1, _id: 1 }).skip((page - 1) * limit).limit(limit)),
    Event.countDocuments(query),
  ])
  return { events, total }
}

// Modifie un événement de l'organisateur, seulement s'il est toujours dans le statut attendu
// et (si newCapacity est donné) si les places déjà prises tiennent dans la nouvelle capacité.
// Renvoie null si la condition n'est plus remplie.
export function updateOwned({ eventId, userId, status, newCapacity }, changes) {
  const filter = { _id: eventId, organizer: userId, status }
  if (newCapacity !== undefined) filter.seatsTaken = { $lte: newCapacity }
  return withOrganizer(
    Event.findOneAndUpdate(filter, { $set: changes }, { returnDocument: 'after', runValidators: true }),
  )
}

// Résumés d'événements (format annexe C) indexés par identifiant : Map<id, résumé>.
export async function findSummaries(eventIds) {
  const ids = [...new Set(eventIds.map(String))]
  const events = await Event.find({ _id: { $in: ids } }, 'title venue address startDate endDate').lean()
  return new Map(
    events.map((event) => [
      String(event._id),
      {
        id: String(event._id),
        title: event.title,
        venue: event.venue,
        address: { street: event.address.street, postalCode: event.address.postalCode, city: event.address.city },
        startsAt: event.startDate.toISOString(),
        endsAt: event.endDate.toISOString(),
      },
    ]),
  )
}

// Garde `quantity` places de façon atomique : le $inc n'a lieu que si l'événement est publié,
// pas encore terminé et qu'il reste assez de places (deux demandes simultanées ne peuvent pas dépasser la capacité).
// Réussite : { ok: true, priceCents }. Échec : { ok: false, reason, availableSeats }
// avec reason = 'not_found' | 'not_bookable' | 'insufficient_seats'.
export async function holdSeats(eventId, quantity, now = new Date()) {
  const held = await Event.findOneAndUpdate(
    {
      _id: eventId,
      status: 'published',
      endDate: { $gt: now },
      $expr: { $lte: [{ $add: ['$seatsTaken', quantity] }, '$capacity'] },
    },
    { $inc: { seatsTaken: quantity } },
    { returnDocument: 'after', projection: 'priceCents' },
  ).lean()
  if (held) return { ok: true, priceCents: held.priceCents }

  // Échec : on cherche pourquoi pour répondre 404, 409 « terminé » ou 409 « plus assez de places ».
  const event = await Event.findOne({ _id: eventId }, 'status endDate capacity seatsTaken').lean()
  if (!event || event.status !== 'published') return { ok: false, reason: 'not_found', availableSeats: 0 }
  if (event.endDate <= now) return { ok: false, reason: 'not_bookable', availableSeats: 0 }
  return { ok: false, reason: 'insufficient_seats', availableSeats: Math.max(0, event.capacity - event.seatsTaken) }
}

// Rend `quantity` places (réservation abandonnée, expirée ou échec de création).
export async function releaseSeats(eventId, quantity) {
  await Event.updateOne({ _id: eventId, seatsTaken: { $gte: quantity } }, { $inc: { seatsTaken: -quantity } })
}

// Enregistre (ou remplace) l'image d'un événement de l'organisateur, puis note sa date sur l'événement.
// Renvoie l'événement à jour, ou null s'il n'appartient pas (ou plus) à cet organisateur.
export async function saveImage({ eventId, userId }, { contentType, data }, now = new Date()) {
  await EventImage.updateOne({ event: eventId }, { $set: { contentType, data } }, { upsert: true })
  return withOrganizer(
    Event.findOneAndUpdate({ _id: eventId, organizer: userId }, { $set: { imageUpdatedAt: now } }, { returnDocument: 'after' }),
  )
}

// Image d'un événement publié : { contentType, data, updatedAt } ou null.
export async function findPublishedImage(eventId) {
  const published = await Event.exists({ _id: eventId, status: 'published', imageUpdatedAt: { $exists: true } })
  if (!published) return null
  return EventImage.findOne({ event: eventId }, 'contentType data updatedAt')
}
