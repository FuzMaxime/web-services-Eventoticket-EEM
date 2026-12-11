import { randomBytes } from 'node:crypto'
import mongoose from 'mongoose'

// 128 bits aléatoires en hexadécimal (32 caractères) : un code impossible à deviner.
export const generateTicketCode = () => randomBytes(16).toString('hex')

const ticketSchema = new mongoose.Schema(
  {
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    holder: {
      firstName: { type: String, required: true, trim: true },
      lastName: { type: String, required: true, trim: true },
    },
    code: { type: String, required: true, unique: true, default: generateTicketCode },
  },
  { timestamps: true },
)

ticketSchema.index({ user: 1, event: 1 })

export const Ticket = mongoose.model('Ticket', ticketSchema)
