// Le module réservation ne connaît du catalogue que son API publique, jamais ses modèles.
import * as catalog from '../catalog/catalog.api.js'
import { notFound } from '../shared/http-error.js'
import { Ticket } from './ticket.model.js'

const OBJECT_ID = /^[a-f\d]{24}$/i

// Format de l'annexe C : le billet et le résumé de son événement, fourni par le catalogue.
function toTicketDto(ticket, event) {
  return {
    id: String(ticket._id),
    code: ticket.code,
    bookingId: String(ticket.booking),
    holder: { firstName: ticket.holder.firstName, lastName: ticket.holder.lastName },
    event: event ?? { id: String(ticket.event) },
  }
}

// Billets de l'acheteur, à venir (événement pas encore terminé, du plus proche au plus lointain)
// ou passés (du plus récent au plus ancien).
// Les dates des événements appartiennent au catalogue : on filtre donc après avoir récupéré leurs résumés.
// Un acheteur n'a que quelques dizaines de billets, le tri en mémoire reste raisonnable.
export async function listUserTickets(userId, { period, page, limit }, now = new Date()) {
  const tickets = await Ticket.find({ user: userId }).lean()
  const events = await catalog.getEventSummaries(tickets.map((ticket) => ticket.event))

  const isUpcoming = (event) => new Date(event.endsAt) > now
  const byStart = (a, b) => new Date(a.event.startsAt) - new Date(b.event.startsAt)

  const selected = tickets
    .map((ticket) => toTicketDto(ticket, events.get(String(ticket.event))))
    .filter((ticket) => ticket.event.endsAt && isUpcoming(ticket.event) === (period === 'upcoming'))
    // Cahier des charges : billets triés par date de début croissante (à venir comme passés).
    .sort((a, b) => byStart(a, b) || a.id.localeCompare(b.id))

  const total = selected.length
  return {
    data: selected.slice((page - 1) * limit, page * limit),
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  }
}

// Seul l'acheteur voit son billet : pour les autres, il n'existe pas (404).
export async function getUserTicket(userId, ticketId) {
  if (!OBJECT_ID.test(ticketId)) throw notFound('Billet introuvable')
  const ticket = await Ticket.findOne({ _id: ticketId, user: userId }).lean()
  if (!ticket) throw notFound('Billet introuvable')
  const events = await catalog.getEventSummaries([ticket.event])
  return toTicketDto(ticket, events.get(String(ticket.event)))
}
