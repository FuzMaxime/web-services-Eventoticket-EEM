import mongoose from 'mongoose'

// Adresse postale de l'événement.
const addressSchema = new mongoose.Schema(
  {
    street: { type: String, required: true, trim: true, maxlength: 200 },
    postalCode: { type: String, required: true, match: /^\d{5}$/ },
    city: { type: String, required: true, trim: true, maxlength: 100 },
  },
  { _id: false },
)

export const CATEGORIES = ['concert', 'party', 'festival', 'show', 'conference']
export const EVENT_STATUSES = ['draft', 'published']

// Les règles qui dépendent du moment (date de début future à la publication,
// champs figés une fois publié, événement passé) sont vérifiées par le service,
// pas ici : le schéma doit pouvoir enregistrer des événements passés.
const eventSchema = new mongoose.Schema(
  {
    organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    category: { type: String, enum: CATEGORIES, required: true },
    venue: { type: String, required: true, trim: true, maxlength: 120 },
    address: { type: addressSchema, required: true },
    startDate: { type: Date, required: true },
    endDate: {
      type: Date,
      required: true,
      validate: {
        validator(value) {
          return !this.startDate || value > this.startDate
        },
        message: 'La date de fin doit être postérieure à la date de début',
      },
    },
    capacity: { type: Number, required: true, min: 1, max: 10_000, validate: Number.isInteger },
    priceCents: { type: Number, required: true, min: 100, max: 100_000, validate: Number.isInteger },
    // Places vendues ou gardées par une réservation en attente.
    // Incrémenté de façon atomique ({ $inc } conditionné à la capacité) pour gérer les réservations simultanées.
    seatsTaken: { type: Number, required: true, default: 0, min: 0, validate: Number.isInteger },
    status: { type: String, enum: EVENT_STATUSES, required: true, default: 'draft' },
    publishedAt: { type: Date },
    imageUpdatedAt: { type: Date },
  },
  { timestamps: true },
)

// Liste publique : événements publiés et à venir, triés par date.
eventSchema.index({ status: 1, endDate: 1, startDate: 1 })

export const Event = mongoose.model('Event', eventSchema)
