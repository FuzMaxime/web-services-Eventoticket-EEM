<template>
  <q-page>
    <div class="container">
      <h1 class="text-h3 q-mb-lg">Votre réservation</h1>

      <error-banner :problem="problem" />

      <div v-if="!booking && loadingBooking" class="row justify-center q-pa-xl">
        <q-spinner size="48px" color="primary" />
      </div>

      <div v-if="booking" class="row q-col-gutter-lg reverse-wrap">
        <div class="col-12 col-md-8">
          <template v-if="booking.status === 'pending'">
            <q-banner class="timer-banner q-mb-md">
              <template #avatar><q-icon name="timer" color="primary" /></template>
              Vos places sont gardées encore
              <countdown-timer :expires-at="booking.expiresAt" class="text-h6" @expired="onExpired" />
            </q-banner>

            <q-banner v-if="paymentRefused" class="refused-banner q-mb-md" role="alert">
              <template #avatar><q-icon name="credit_card_off" color="negative" /></template>
              Paiement refusé. Vos places restent réservées : vous pouvez réessayer.
            </q-banner>

            <payment-form :amount-in-cents="booking.totalInCents" :loading="paying" @submit="onPay" />
          </template>

          <q-card v-else flat bordered>
            <empty-state :icon="states[booking.status].icon" :message="states[booking.status].message">
              <q-btn
                unelevated
                color="primary"
                :label="states[booking.status].action"
                :to="booking.status === 'paid' ? '/tickets' : `/events/${booking.event.id}`"
              />
            </empty-state>
          </q-card>
        </div>

        <div class="col-12 col-md-4">
          <q-card flat bordered>
            <q-card-section class="q-pa-lg">
              <div class="eyebrow">Résumé de la commande</div>
              <div class="text-h5 q-mt-sm">{{ booking.event.title }}</div>
              <div class="text-muted">{{ formatPeriod(booking.event.startsAt, booking.event.endsAt) }}</div>
              <div class="text-muted">{{ booking.event.venue }}, {{ formatAddress(booking.event.address) }}</div>

              <q-separator class="q-my-md" />

              <div class="row justify-between">
                <span>{{ booking.quantity }} × {{ formatPrice(booking.unitPriceInCents) }}</span>
                <span class="text-h6">{{ formatPrice(booking.totalInCents) }}</span>
              </div>
            </q-card-section>

            <q-card-actions v-if="booking.status === 'pending'" class="q-px-lg q-pb-lg">
              <q-btn
                flat
                no-caps
                color="negative"
                class="full-width"
                label="Abandonner la réservation"
                :loading="releasing"
                :disable="paying"
                @click="onRelease"
              />
            </q-card-actions>
          </q-card>
        </div>
      </div>
    </div>
  </q-page>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useQuasar } from 'quasar'
import CountdownTimer from '@/components/CountdownTimer.vue'
import EmptyState from '@/components/EmptyState.vue'
import ErrorBanner from '@/components/ErrorBanner.vue'
import PaymentForm from '@/components/form/PaymentForm.vue'
import { useBookingStore } from '@/stores/booking.js'
import { formatAddress, formatPeriod, formatPrice } from '@/utils/format.js'

const route = useRoute()
const $q = useQuasar()
const bookings = useBookingStore()

const booking = ref(null)
const loadingBooking = ref(false)
const paying = ref(false)
const releasing = ref(false)
const paymentRefused = ref(false)
const problem = ref(null)

const states = {
  paid: { icon: 'check_circle', message: 'Paiement accepté, vos billets sont prêts.', action: 'Voir mes billets' },
  released: { icon: 'undo', message: 'Réservation abandonnée, les places ont été rendues.', action: "Revoir l'événement" },
  expired: { icon: 'timer_off', message: 'Délai dépassé, les places ont été rendues.', action: "Revoir l'événement" },
}

async function loadBooking() {
  loadingBooking.value = true
  try {
    booking.value = await bookings.get(route.params.id)
  } catch (error) {
    problem.value = error.problem
  } finally {
    loadingBooking.value = false
  }
}

onMounted(loadBooking)

async function onPay(payment) {
  paying.value = true
  problem.value = null
  paymentRefused.value = false
  try {
    const result = await bookings.pay(booking.value.id, payment)
    if (result.status === 'refused') {
      // Carte refusée : la réservation reste en attente, l'acheteur peut réessayer.
      paymentRefused.value = true
    } else {
      // Paiement accepté : on recharge la réservation, désormais payée.
      booking.value = await bookings.get(booking.value.id)
    }
  } catch (error) {
    problem.value = error.problem
    // 409 : la réservation a changé d'état (expirée, déjà payée…), on affiche le nouvel état.
    if (error.status === 409) await refresh()
  } finally {
    paying.value = false
  }
}

function onRelease() {
  $q.dialog({
    title: 'Abandonner la réservation ?',
    message: 'Vos places seront rendues immédiatement.',
    cancel: { flat: true, label: 'Garder mes places' },
    ok: { unelevated: true, color: 'negative', label: 'Abandonner' },
    persistent: true,
  }).onOk(async () => {
    releasing.value = true
    problem.value = null
    try {
      // L'API répond 204 sans corps : on recharge la réservation, désormais released.
      await bookings.release(booking.value.id)
      booking.value = await bookings.get(booking.value.id)
    } catch (error) {
      problem.value = error.problem
      if (error.status === 409) await refresh()
    } finally {
      releasing.value = false
    }
  })
}

// Recharge la réservation sans masquer la page.
async function refresh() {
  try {
    booking.value = await bookings.get(route.params.id)
  } catch {
    // On garde l'affichage actuel.
  }
}

// Le serveur passe la réservation à expired dès qu'on la relit après le délai.
// Si l'horloge du navigateur est un peu en avance, on réessaie une fois.
async function onExpired() {
  paymentRefused.value = false
  await refresh()
  if (booking.value?.status === 'pending') setTimeout(refresh, 2000)
}
</script>

<style scoped lang="scss">
.timer-banner {
  background: rgba($primary, 0.14);
  border: 1px solid rgba($primary, 0.5);
  border-radius: $generic-border-radius;
}

.refused-banner {
  background: rgba($negative, 0.12);
  border: 1px solid rgba($negative, 0.4);
  border-radius: $generic-border-radius;
}
</style>
