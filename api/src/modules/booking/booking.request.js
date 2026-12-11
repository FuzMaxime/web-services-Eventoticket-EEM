import { z } from 'zod'
import { BOOKING_STATUSES } from './booking.model.js'

export const CreateBookingSchema = z.object({
  quantity: z
    .number('La quantité doit être un nombre')
    .int('La quantité doit être un nombre entier')
    .min(1, 'Il faut réserver au moins 1 place')
    .max(10, 'On ne peut pas réserver plus de 10 places'),
})

// Paramètres d'URL : tout arrive en chaîne, d'où z.coerce pour page et limit.
export const ListBookingsQuerySchema = z.object({
  status: z.enum(BOOKING_STATUSES, `Le statut doit être : ${BOOKING_STATUSES.join(', ')}`).optional(),
  eventId: z.string().regex(/^[0-9a-f]{24}$/i, "Identifiant d'événement invalide").optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(20).default(20),
})

// « À venir » : l'événement n'est pas terminé. « Passés » : il est terminé.
export const TICKET_PERIODS = ['upcoming', 'past']

export const ListTicketsQuerySchema = z.object({
  period: z.enum(TICKET_PERIODS, `La période doit être : ${TICKET_PERIODS.join(', ')}`).default('upcoming'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(20).default(20),
})
