import { defineStore } from 'pinia'
import { API_URL } from '@/config.js'

// Erreur de l'API : `status` HTTP et `problem` au format Problem Details (affiché par ErrorBanner).
export class ApiError extends Error {
  constructor(status, problem) {
    super(problem.title)
    this.status = status
    this.problem = problem
  }
}

// Le jeton d'accès voyage en cookie : credentials: 'include' suffit.
// À remplacer par le client HTTP commun quand la partie auth le fournira (renouvellement du jeton sur 401).
export async function request(method, path, body) {
  let res
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      credentials: 'include',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError(0, { title: 'Serveur injoignable', detail: 'Vérifiez votre connexion puis réessayez.' })
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null)
  if (!res.ok) throw new ApiError(res.status, data?.title ? data : { title: `Erreur ${res.status}` })
  return data
}

export const useBookingStore = defineStore('booking', {
  actions: {
    // Garde les places : renvoie la réservation en attente (409 si une autre est déjà en attente).
    create(eventId, quantity) {
      return request('POST', `/events/${eventId}/bookings`, { quantity })
    },

    get(bookingId) {
      return request('GET', `/bookings/${bookingId}`)
    },

    // Réservation en attente de l'acheteur pour cet événement, ou null.
    async findPending(eventId) {
      const params = new URLSearchParams({ status: 'pending', eventId, limit: '1' })
      const { data } = await request('GET', `/users/me/bookings?${params}`)
      return data[0] ?? null
    },

    // Abandon : les places sont rendues. Réponse 204, sans corps.
    release(bookingId) {
      return request('DELETE', `/bookings/${bookingId}`)
    },

    // payment : { billingAddress, card }, tel qu'émis par PaymentForm. Renvoie le paiement : status succeeded ou refused (carte refusée, réservation toujours en attente).
    pay(bookingId, payment) {
      return request('POST', `/bookings/${bookingId}/payments`, payment)
    },
  },
})
