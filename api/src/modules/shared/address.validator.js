import { z } from 'zod'

export const addressInputSchema = z
  .object({
    street: z.string().trim().min(1).max(200),
    postalCode: z.string().regex(/^\d{5}$/, 'Le code postal doit contenir 5 chiffres'),
    city: z.string().trim().min(1).max(100),
  })
  .strict()
