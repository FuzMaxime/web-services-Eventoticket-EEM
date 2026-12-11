import { defineStore } from 'pinia'
import { request } from '@/stores/booking.js'

export const useTicketStore = defineStore('tickets', {
  actions: {
    // period : upcoming ou past. Renvoie { data, meta }.
    list(period, page = 1) {
      const params = new URLSearchParams({ period, page: String(page) })
      return request('GET', `/users/me/tickets?${params}`)
    },

    get(ticketId) {
      return request('GET', `/users/me/tickets/${ticketId}`)
    },
  },
})
