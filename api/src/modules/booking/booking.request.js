import { z } from 'zod'
import { OBJECT_ID_PATTERN } from '../../common/object-id.js'
import { paginationSchema } from '../../common/pagination.js'
import { BOOKING_STATUSES } from '../../db/models/index.js'

export const CreateBookingSchema = z.object({
  quantity: z
    .number('La quantité doit être un nombre')
    .int('La quantité doit être un nombre entier')
    .min(1, 'Il faut réserver au moins 1 place')
    .max(10, 'On ne peut pas réserver plus de 10 places'),
})

// Paramètres d'URL : tout arrive en chaîne (la pagination est convertie par paginationSchema).
export const ListBookingsQuerySchema = paginationSchema.extend({
  status: z.enum(BOOKING_STATUSES, `Le statut doit être : ${BOOKING_STATUSES.join(', ')}`).optional(),
  eventId: z.string().regex(OBJECT_ID_PATTERN, "Identifiant d'événement invalide").optional(),
})

// « À venir » : l'événement n'est pas terminé. « Passés » : il est terminé.
export const TICKET_PERIODS = ['upcoming', 'past']

export const ListTicketsQuerySchema = paginationSchema.extend({
  period: z.enum(TICKET_PERIODS, `La période doit être : ${TICKET_PERIODS.join(', ')}`).default('upcoming'),
})
