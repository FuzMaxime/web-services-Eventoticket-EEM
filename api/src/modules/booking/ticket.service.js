import { httpError } from '../../common/errors.js'
import { isObjectId } from '../../common/object-id.js'
import { toPage } from '../../common/pagination.js'
import * as eventRepository from '../../db/repositories/event.repository.js'
import * as ticketRepository from '../../db/repositories/ticket.repository.js'

// Format de l'annexe C : le billet et le résumé de son événement.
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
// Les dates sont celles des événements : on filtre donc après avoir récupéré leurs résumés.
// Un acheteur n'a que quelques dizaines de billets, le tri en mémoire reste raisonnable.
export async function listUserTickets(userId, { period, page, limit }, now = new Date()) {
  const tickets = await ticketRepository.findByUser(userId)
  const events = await eventRepository.findSummaries(tickets.map((ticket) => ticket.event))

  const isUpcoming = (event) => new Date(event.endsAt) > now
  const byStart = (a, b) => new Date(a.event.startsAt) - new Date(b.event.startsAt)

  const selected = tickets
    .map((ticket) => toTicketDto(ticket, events.get(String(ticket.event))))
    .filter((ticket) => ticket.event.endsAt && isUpcoming(ticket.event) === (period === 'upcoming'))
    // Cahier des charges : billets triés par date de début croissante (à venir comme passés).
    .sort((a, b) => byStart(a, b) || a.id.localeCompare(b.id))

  return toPage(selected.slice((page - 1) * limit, page * limit), selected.length, page, limit)
}

// Seul l'acheteur voit son billet : pour les autres, il n'existe pas (404).
export async function getUserTicket(userId, ticketId) {
  const ticket = isObjectId(ticketId) ? await ticketRepository.findOwned(userId, ticketId) : null
  if (!ticket) throw httpError(404, 'Billet introuvable')
  const events = await eventRepository.findSummaries([ticket.event])
  return toTicketDto(ticket, events.get(String(ticket.event)))
}
