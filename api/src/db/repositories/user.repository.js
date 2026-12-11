import { User } from '../models/index.js'

export const existsByEmail = (email) => User.exists({ email })

export const create = (data) => User.create(data)

// L'empreinte du mot de passe n'est jamais renvoyée par défaut : on la demande explicitement.
export const findByEmailWithHash = (email) => User.findOne({ email }).select('+passwordHash')

export const findById = (id) => User.findById(id)

// Nom d'un utilisateur, ou null s'il n'existe plus.
export async function findName(id) {
  const user = await User.findById(id, 'firstName lastName').lean()
  return user ? { firstName: user.firstName, lastName: user.lastName } : null
}
