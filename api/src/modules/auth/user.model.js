import mongoose from 'mongoose'

export const ROLES = ['user', 'organizer']

const userSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true, minlength: 1, maxlength: 50 },
    lastName: { type: String, required: true, trim: true, minlength: 1, maxlength: 50 },
    // Stockée en minuscules : l'unicité ne tient pas compte de la casse.
    email: { type: String, required: true, trim: true, lowercase: true, unique: true },
    // Empreinte argon2 ; jamais renvoyée par défaut.
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, required: true, default: 'user' },
    organizationName: {
      type: String,
      trim: true,
      minlength: 2,
      maxlength: 100,
      required() {
        return this.role === 'organizer'
      },
      validate: {
        validator(value) {
          return this.role === 'organizer' || value == null
        },
        message: "Le nom de l'organisation est réservé aux organisateurs",
      },
    },
  },
  { timestamps: true },
)

export const User = mongoose.model('User', userSchema)
