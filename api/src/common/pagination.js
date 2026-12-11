import { z } from 'zod'

// Entier positif écrit en chiffres ("2") : les paramètres d'URL arrivent en texte.
// On refuse les formes que Number() accepterait pourtant ("1e1", " 1", "0x10", "1.0").
const positiveIntParam = (max) =>
  z
    .string()
    .regex(/^[1-9]\d{0,5}$/, 'Entier positif attendu')
    .transform(Number)
    .pipe(z.number().max(max, `Doit être inférieur ou égal à ${max}`))

export const paginationSchema = z.object({
  page: positiveIntParam(100_000).default(1),
  limit: positiveIntParam(20).default(20),
})

// Format imposé pour toutes les listes : { data, meta }.
export const toPage = (data, total, page, limit) => ({
  data,
  meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
})
