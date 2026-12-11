import mongoose from 'mongoose'

export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']

// Image d'un événement (une au plus). Rangée à part pour que les listes d'événements
// ne chargent jamais les octets de l'image.
const eventImageSchema = new mongoose.Schema(
  {
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, unique: true },
    contentType: { type: String, enum: IMAGE_TYPES, required: true },
    data: { type: Buffer, required: true },
  },
  { timestamps: true },
)

export const EventImage = mongoose.model('EventImage', eventImageSchema)
