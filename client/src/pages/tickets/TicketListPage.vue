<template>
  <q-page>
    <div class="container" style="max-width: 760px">
      <h1 class="text-h3 q-mb-lg">Mes billets</h1>

      <error-banner :problem="problem" />

      <q-tabs v-model="period" align="left" no-caps active-color="primary" indicator-color="primary" @update:model-value="onPeriodChange">
        <q-tab name="upcoming" label="À venir" />
        <q-tab name="past" label="Passés" />
      </q-tabs>
      <q-separator class="q-mb-lg" />

      <div v-if="loading" class="row justify-center q-pa-xl">
        <q-spinner color="primary" size="48px" />
      </div>
      <empty-state v-else-if="!tickets.length" icon="confirmation_number" message="Aucun billet ici pour le moment.">
        <q-btn unelevated color="primary" label="Explorer les événements" to="/events" />
      </empty-state>
      <div v-else class="column q-gutter-y-md">
        <ticket-card v-for="ticket in tickets" :key="ticket.id" :ticket="ticket" />

        <div v-if="meta.totalPages > 1" class="row justify-center">
          <q-pagination v-model="page" :max="meta.totalPages" direction-links unelevated @update:model-value="onPageChange" />
        </div>
      </div>
    </div>
  </q-page>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import EmptyState from '@/components/EmptyState.vue'
import ErrorBanner from '@/components/ErrorBanner.vue'
import TicketCard from '@/components/TicketCard.vue'
import { useTicketStore } from '@/stores/tickets.js'

const router = useRouter()
const ticketStore = useTicketStore()

const tickets = ref([])
const meta = ref({ page: 1, totalPages: 1 })
const loading = ref(false)
const problem = ref(null)

const period = ref('upcoming')
const page = ref(1)

async function load() {
  loading.value = true
  problem.value = null
  try {
    const result = await ticketStore.list(period.value, page.value)
    tickets.value = result.data
    meta.value = result.meta
  } catch (error) {
    if (error.status === 401) {
      await router.push({ name: 'login', query: { redirect: '/tickets' } })
      return
    }
    tickets.value = []
    problem.value = error.problem
  } finally {
    loading.value = false
  }
}

onMounted(load)

function onPeriodChange() {
  page.value = 1
  load()
}

function onPageChange() {
  load()
}
</script>
