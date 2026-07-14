<template>
  <v-container fluid class="pa-6">
    <div class="st-page-shell">
      <div class="st-header-row align-start gap-3 flex-wrap">
        <v-btn icon="mdi-arrow-left" variant="text" @click="$router.push('/games')" />
        <div class="flex-grow-1">
          <div class="d-flex align-center gap-2 flex-wrap">
            <h1 class="st-page-title">Live Standings</h1>
            <v-chip
              v-if="game"
              :color="game.status === 'active' ? 'success' : 'grey'"
              label
              size="small"
            >
              {{ game.status === 'active' ? 'LIVE' : 'COMPLETED' }}
            </v-chip>
          </div>
          <p class="st-page-subtitle">
            {{ game?.name || 'Game' }} · Round {{ game?.current_round ?? 0 }}
            <span v-if="lastRefresh"> · Updated {{ lastRefresh }}</span>
          </p>
        </div>
        <div class="d-flex align-center gap-2 flex-wrap">
          <v-btn
            :color="autoRefresh ? 'primary' : 'grey'"
            :variant="autoRefresh ? 'tonal' : 'outlined'"
            size="small"
            rounded="pill"
            :prepend-icon="autoRefresh ? 'mdi-refresh-auto' : 'mdi-refresh'"
            @click="toggleAutoRefresh"
          >
            {{ autoRefresh ? 'Auto refresh' : 'Refresh off' }}
          </v-btn>
          <v-btn
            icon="mdi-refresh"
            size="small"
            variant="text"
            color="primary"
            :loading="refreshing"
            @click="doRefresh"
          />
        </div>
      </div>

      <div v-if="loading" class="text-center py-16">
        <v-progress-circular indeterminate color="primary" size="56" />
      </div>

      <v-card v-else color="surface" rounded="xl" elevation="0" class="st-panel">
        <v-card-title class="pa-5 pb-3 d-flex align-center">
          <v-icon color="secondary" class="mr-2">mdi-trophy</v-icon>
          Standings
          <v-spacer />
          <v-chip size="x-small" color="surface-variant" label>
            {{ leaderboard.length }} players
          </v-chip>
        </v-card-title>
        <v-card-text class="pa-0">
          <transition-group name="standings-shift" tag="div">
            <div
              v-for="entry in leaderboard"
              :key="entry.player_id"
              class="d-flex align-center px-5 py-3 standings-row"
              :class="{
                'standings-row-updated': changedPlayerIds.includes(entry.player_id),
                'standings-row-rise': movementByPlayer[entry.player_id] > 0,
                'standings-row-drop': movementByPlayer[entry.player_id] < 0,
              }"
            >
              <div class="rank-badge mr-3" :class="`rank-${entry.rank}`">
                <v-icon
                  v-if="entry.rank <= 3"
                  :color="['secondary', 'grey-lighten-2', 'amber-darken-3'][entry.rank - 1]"
                  size="18"
                >mdi-crown</v-icon>
                <span v-else class="text-caption font-weight-bold text-medium-emphasis">
                  {{ entry.rank }}
                </span>
              </div>

              <v-avatar :color="entry.avatar_color" size="34" rounded="lg" class="mr-3">
                <span class="st-avatar-initial-md">
                  {{ initials(entry.player_name) }}
                </span>
              </v-avatar>

              <div class="flex-grow-1">
                <div class="text-body-2 font-weight-medium d-flex align-center gap-2 flex-wrap">
                  <span>{{ entry.player_name }}</span>
                  <v-chip
                    v-if="movementByPlayer[entry.player_id] > 0"
                    size="x-small"
                    color="success"
                    variant="tonal"
                    label
                    class="movement-chip"
                  >
                    <v-icon size="12" start>mdi-arrow-up-bold</v-icon>
                    +{{ movementByPlayer[entry.player_id] }}
                  </v-chip>
                  <v-chip
                    v-else-if="movementByPlayer[entry.player_id] < 0"
                    size="x-small"
                    color="error"
                    variant="tonal"
                    label
                    class="movement-chip"
                  >
                    <v-icon size="12" start>mdi-arrow-down-bold</v-icon>
                    {{ movementByPlayer[entry.player_id] }}
                  </v-chip>
                </div>
                <div class="text-caption text-medium-emphasis">
                  {{ entry.rounds_played }} rounds · {{ entry.times_bidder }} bids
                  <span v-if="entry.times_bidder > 0">
                    ({{ Math.round((entry.bids_won / entry.times_bidder) * 100) }}% won)
                  </span>
                </div>
              </div>

              <v-chip
                :color="entry.current_score >= 0 ? 'success' : 'error'"
                size="small"
                label
                class="font-weight-black"
              >
                {{ entry.current_score >= 0 ? '+' : '' }}{{ entry.current_score }}
              </v-chip>
            </div>
          </transition-group>

          <div v-if="!leaderboard.length" class="text-center pa-12 text-medium-emphasis">
            <v-icon size="56" class="mb-3 opacity-30">mdi-trophy-outline</v-icon>
            <div>No standings available yet.</div>
          </div>
        </v-card-text>
      </v-card>
    </div>
  </v-container>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import { gamesAPI } from '@/api'

const route = useRoute()
const gameId = route.params.id

const loading = ref(true)
const refreshing = ref(false)
const autoRefresh = ref(true)
const game = ref(null)
const leaderboard = ref([])
const lastRefresh = ref(null)
const changedPlayerIds = ref([])
const movementByPlayer = ref({})

let refreshTimer = null
let clearChangesTimer = null

function initials(n = '') {
  return n.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
}

function markChanges(nextRows) {
  if (!leaderboard.value.length) {
    changedPlayerIds.value = []
    movementByPlayer.value = {}
    return
  }

  const previousByPlayer = new Map(
    leaderboard.value.map((row) => [row.player_id, row])
  )

  const changed = nextRows
    .filter((row) => {
      const prev = previousByPlayer.get(row.player_id)
      if (!prev) return true
      return prev.current_score !== row.current_score || prev.rank !== row.rank
    })
    .map((row) => row.player_id)

  const nextMovement = {}
  for (const row of nextRows) {
    const prev = previousByPlayer.get(row.player_id)
    if (!prev) continue
    const movement = prev.rank - row.rank
    if (movement !== 0) nextMovement[row.player_id] = movement
  }

  changedPlayerIds.value = changed
  movementByPlayer.value = nextMovement

  if (clearChangesTimer) clearTimeout(clearChangesTimer)
  if (changed.length) {
    clearChangesTimer = setTimeout(() => {
      changedPlayerIds.value = []
      movementByPlayer.value = {}
    }, 1800)
  }
}

async function fetchAll(quiet = false) {
  if (!quiet) loading.value = true
  else refreshing.value = true

  try {
    const [gameRes, leaderboardRes] = await Promise.all([
      gamesAPI.get(gameId),
      gamesAPI.leaderboard(gameId),
    ])

    markChanges(leaderboardRes.data)
    game.value = gameRes.data
    leaderboard.value = leaderboardRes.data
    lastRefresh.value = new Date().toLocaleTimeString()
  } finally {
    loading.value = false
    refreshing.value = false
  }
}

async function doRefresh() {
  await fetchAll(true)
}

function stopAutoRefresh() {
  if (refreshTimer) {
    clearInterval(refreshTimer)
    refreshTimer = null
  }
}

function startAutoRefresh() {
  stopAutoRefresh()
  refreshTimer = setInterval(() => fetchAll(true), 5000)
}

function toggleAutoRefresh() {
  autoRefresh.value = !autoRefresh.value
  if (autoRefresh.value) startAutoRefresh()
  else stopAutoRefresh()
}

onMounted(async () => {
  await fetchAll()
  if (autoRefresh.value) startAutoRefresh()
})

onUnmounted(() => {
  stopAutoRefresh()
  if (clearChangesTimer) clearTimeout(clearChangesTimer)
})
</script>

<style scoped>
.standings-row {
  transition: background-color 0.35s ease;
}

.standings-row + .standings-row {
  border-top: 1px solid rgba(var(--st-primary-rgb), 0.08);
}

.standings-row-updated {
  background: rgba(var(--st-secondary-rgb), 0.14);
}

.standings-row-rise {
  animation: rank-rise 0.45s ease;
}

.standings-row-drop {
  animation: rank-drop 0.45s ease;
}

.movement-chip {
  animation: movement-pop 0.35s ease;
}

.standings-shift-move {
  transition: transform 0.45s cubic-bezier(0.22, 0.61, 0.36, 1);
}

.standings-shift-enter-active,
.standings-shift-leave-active {
  transition: all 0.25s ease;
}

.standings-shift-enter-from,
.standings-shift-leave-to {
  opacity: 0;
  transform: translateY(8px);
}

@keyframes rank-rise {
  0% {
    box-shadow: inset 0 0 0 0 rgba(34, 197, 94, 0.38);
  }
  100% {
    box-shadow: inset 0 0 0 14px rgba(34, 197, 94, 0);
  }
}

@keyframes rank-drop {
  0% {
    box-shadow: inset 0 0 0 0 rgba(239, 68, 68, 0.34);
  }
  100% {
    box-shadow: inset 0 0 0 14px rgba(239, 68, 68, 0);
  }
}

@keyframes movement-pop {
  0% {
    transform: scale(0.8);
    opacity: 0;
  }
  100% {
    transform: scale(1);
    opacity: 1;
  }
}

.rank-badge {
  width: 28px;
  height: 28px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  background: rgba(var(--st-primary-rgb), 0.08);
}
</style>
