import { z } from 'zod'
import { CATEGORIES } from './model.js'
import { addressInputSchema } from '../shared/address.validator.js'
import { paginationSchema } from '../shared/pagination.validator.js'

const eventFields = z
  .object({
    title: z.string().trim().min(3).max(120),
    description: z.string().trim().min(1).max(2000),
    category: z.enum(CATEGORIES),
    venue: z.string().trim().min(1).max(120),
    address: addressInputSchema,
    startsAt: z.iso.datetime(),
    endsAt: z.iso.datetime(),
    priceInCents: z.number().int().min(100).max(100000),
    capacity: z.number().int().min(1).max(10000),
  })
  .strict() // strict() : pas de champ supplémentaire autorisé

export const createEventSchema = eventFields
  .refine((data) => new Date(data.endsAt) > new Date(data.startsAt), {
    message: 'La date de fin doit être après la date de début',
    path: ['endsAt'],
  })
  .refine((data) => new Date(data.startsAt) > new Date(), {
    message: 'La date de début doit être dans le futur',
    path: ['startsAt'],
  })

// Modification : tous les champs sont optionnels, et on peut publier.
export const updateEventSchema = eventFields
  .partial()
  .extend({ status: z.literal('published').optional() })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Aucun champ à modifier',
  })

// Query de GET /events : pagination + filtres.
export const listEventsQuerySchema = paginationSchema
  .extend({
    city: z.string().trim().min(1).max(100).optional(),
    category: z.enum(CATEGORIES).optional(),
  })
  .strict()

// Un id MongoDB fait 24 caractères hexadécimaux.
export const eventIdParamsSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/),
})
