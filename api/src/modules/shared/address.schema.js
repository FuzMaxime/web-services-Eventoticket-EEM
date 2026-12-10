import mongoose from 'mongoose'

// Adresse postale : utilisée par les événements et l'adresse de facturation.
export const addressSchema = new mongoose.Schema(
  {
    street: { type: String, required: true, trim: true, maxlength: 200 },
    postalCode: { type: String, required: true, match: /^\d{5}$/ },
    city: { type: String, required: true, trim: true, maxlength: 100 },
  },
  { _id: false },
)
