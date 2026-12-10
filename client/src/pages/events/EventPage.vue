<template>
  <q-page>
    <div class="container">
      <q-breadcrumbs class="q-mb-md text-muted" active-color="grey-5">
        <q-breadcrumbs-el label="Accueil" to="/" />
        <q-breadcrumbs-el label="Événements" to="/events" />
        <q-breadcrumbs-el :label="event.title" />
      </q-breadcrumbs>

      <error-banner :problem="problem" />

      <h1 class="text-h2 q-mb-lg">{{ event.title }}</h1>

      <div class="row q-col-gutter-lg">
        <div class="col-12 col-md-8">
          <event-cover :image-url="event.imageUrl" :category="event.category" :title="event.title" />

          <q-card flat bordered class="q-mt-lg">
            <q-card-section class="q-pa-lg">
              <h2 class="text-h5 q-mb-md">Description</h2>
              <div style="white-space: pre-line">{{ event.description }}</div>
            </q-card-section>
          </q-card>
        </div>

        <div class="col-12 col-md-4">
          <div class="column q-gutter-y-md">
            <q-banner v-if="pendingBooking" class="pending-banner">
              <div class="text-weight-bold">Une réservation vous attend</div>
              <div class="text-muted">
                {{ pendingBooking.quantity }} place(s), encore
                <countdown-timer :expires-at="pendingBooking.expiresAt" @expired="pendingBooking = null" />
              </div>
              <template #action>
                <q-btn flat no-caps color="primary" label="Reprendre" :to="`/bookings/${pendingBooking.id}`" />
              </template>
            </q-banner>

            <q-card flat bordered>
              <q-card-section class="q-pa-lg">
                <div class="eyebrow">Prix par place</div>
                <div class="text-h3">{{ formatPrice(event.priceInCents) }}</div>
                <div class="text-muted q-mb-md">{{ event.availableSeats }} places restantes</div>

                <div class="row items-center justify-between q-mb-md">
                  <quantity-stepper v-model="quantity" :max="Math.min(10, event.availableSeats)" />
                  <div class="text-h6">{{ formatPrice(quantity * event.priceInCents) }}</div>
                </div>

                <q-btn
                  unelevated
                  color="primary"
                  size="lg"
                  class="full-width"
                  :label="event.availableSeats ? 'Réserver' : 'Complet'"
                  :disable="!event.availableSeats"
                  :loading="loading"
                  @click="onBook"
                />
                <div class="text-muted text-caption text-center q-mt-sm">
                  Places gardées 10 minutes, le temps de payer.
                </div>
              </q-card-section>
            </q-card>

            <q-card flat bordered>
              <q-card-section class="q-pa-lg column q-gutter-y-md">
                <div>
                  <div class="eyebrow">Lieu</div>
                  <div class="text-weight-bold">{{ event.venue }}</div>
                  <div class="text-muted">{{ formatAddress(event.address) }}</div>
                </div>
                <div>
                  <div class="eyebrow">Date</div>
                  <div>{{ formatPeriod(event.startsAt, event.endsAt) }}</div>
                </div>
                <div>
                  <div class="eyebrow">Organisé par</div>
                  <div>{{ event.organizationName }}</div>
                </div>
                <div>
                  <q-chip color="secondary" :label="categoryLabel(event.category)" class="q-ma-none" />
                </div>
              </q-card-section>
            </q-card>
          </div>
        </div>
      </div>
    </div>
  </q-page>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import CountdownTimer from '@/components/CountdownTimer.vue'
import ErrorBanner from '@/components/ErrorBanner.vue'
import EventCover from '@/components/EventCover.vue'
import QuantityStepper from '@/components/QuantityStepper.vue'
import { demoEvents } from '@/demo/data.js'
import { useBookingStore } from '@/stores/booking.js'
import { categoryLabel } from '@/utils/categories.js'
import { formatAddress, formatPeriod, formatPrice } from '@/utils/format.js'

const route = useRoute()
const router = useRouter()
const bookings = useBookingStore()

// À brancher : l'événement (GET /events/:id)
const event = demoEvents.find((item) => item.id === route.params.id) ?? demoEvents[0]

// Réservation en attente de l'acheteur connecté pour cet événement, ou null.
const pendingBooking = ref(null)
const loading = ref(false)
const problem = ref(null)

const quantity = ref(1)

async function loadPendingBooking() {
  try {
    pendingBooking.value = await bookings.findPending(route.params.id)
  } catch {
    // Visiteur non connecté (401) ou autre erreur : pas de bandeau « Reprendre ».
    pendingBooking.value = null
  }
}

onMounted(loadPendingBooking)

async function onBook() {
  loading.value = true
  problem.value = null
  try {
    const booking = await bookings.create(route.params.id, quantity.value)
    await router.push({ name: 'booking', params: { id: booking.id } })
  } catch (error) {
    if (error.status === 401) {
      await router.push({ name: 'login', query: { redirect: route.fullPath } })
      return
    }
    problem.value = error.problem
    // 409 « déjà une réservation en attente » : le bandeau propose de la reprendre.
    if (error.status === 409) await loadPendingBooking()
  } finally {
    loading.value = false
  }
}
</script>

<style scoped lang="scss">
.pending-banner {
  background: rgba($primary, 0.14);
  border: 1px solid rgba($primary, 0.5);
  border-radius: $radius-lg;
}
</style>
