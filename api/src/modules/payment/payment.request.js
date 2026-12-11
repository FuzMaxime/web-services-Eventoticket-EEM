import { z } from 'zod'
import { isTestCard } from './card-processor.js'

// Une carte est valable jusqu'au dernier jour de son mois d'expiration.
function isExpired({ expiryMonth, expiryYear }, now = new Date()) {
  return expiryYear * 12 + expiryMonth < now.getFullYear() * 12 + now.getMonth() + 1
}

const BillingAddressSchema = z.object({
  street: z.string().trim().min(1, 'La rue est obligatoire').max(200),
  postalCode: z.string().regex(/^\d{5}$/, 'Le code postal doit compter 5 chiffres'),
  city: z.string().trim().min(1, 'La ville est obligatoire').max(100),
})

const CardSchema = z
  .object({
    holderName: z.string().trim().min(1, 'Le nom du titulaire est obligatoire').max(100),
    // Espaces tolérés : « 4242 4242 4242 4242 ».
    number: z
      .string()
      .transform((value) => value.replace(/\s+/g, ''))
      .pipe(z.string().regex(/^\d{16}$/, 'Le numéro de carte doit compter 16 chiffres'))
      .refine(isTestCard, 'Carte inconnue : utilisez une carte de test'),
    expiryMonth: z.number().int().min(1).max(12),
    expiryYear: z.number().int().min(2000).max(2100),
    cvc: z.string().regex(/^\d{3}$/, 'Le cryptogramme doit compter 3 chiffres'),
  })
  .superRefine((card, ctx) => {
    if (isExpired(card)) ctx.addIssue({ code: 'custom', path: ['expiryYear'], message: 'La carte est expirée' })
  })

export const PaymentSchema = z.object({
  billingAddress: BillingAddressSchema,
  card: CardSchema,
})
