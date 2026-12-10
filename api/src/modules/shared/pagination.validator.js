import { z } from 'zod'

// Les paramètres d'URL arrivent en texte ("2") : z.coerce les transforme en nombre.
export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(20).default(20),
})
