import mongoose from 'mongoose'
import { addressSchema } from '../shared/address.schema.js'

export const BOOKING_STATUSES = ['pending', 'paid', 'released', 'expired']

const bookingSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    quantity: { type: Number, required: true, min: 1, max: 10, validate: Number.isInteger },
    // Prix figé au moment de la réservation, en centimes.
    unitPriceCents: { type: Number, required: true, min: 0, validate: Number.isInteger },
    totalCents: { type: Number, required: true, min: 0, validate: Number.isInteger },
    status: { type: String, enum: BOOKING_STATUSES, required: true, default: 'pending' },
    expiresAt: { type: Date, required: true },
    // Renseignés après un paiement accepté (jamais le numéro complet ni le cryptogramme).
    paidAt: { type: Date },
    billingAddress: { type: addressSchema },
    cardHolder: { type: String, trim: true, maxlength: 100 },
    cardLast4: { type: String, match: /^\d{4}$/ },
  },
  { timestamps: true },
)

// Une seule réservation en attente par acheteur et par événement.
bookingSchema.index(
  { user: 1, event: 1 },
  { unique: true, partialFilterExpression: { status: 'pending' } },
)
// Recherche des réservations à expirer par le planificateur.
bookingSchema.index({ status: 1, expiresAt: 1 })
// Historique d'un acheteur.
bookingSchema.index({ user: 1, createdAt: -1 })

export const Booking = mongoose.model('Booking', bookingSchema)
