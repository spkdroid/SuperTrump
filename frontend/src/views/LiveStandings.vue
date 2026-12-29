<template>
  <v-container fluid class="pa-6 st-live-container">
    <div class="st-page-shell">
      <div class="st-header-row align-start gap-3 flex-wrap">
        <v-btn icon="mdi-arrow-left" variant="text" @click="$router.push('/games')" />
        <div class="flex-grow-1">
          <div class="d-flex align-center gap-2 flex-wrap">
            <h1 class="st-page-title st-live-title">Live Standings</h1>
            <v-chip
              v-if="game"
              :color="game.status === 'active' ? 'success' : 'grey'"
              label
              size="small"
            >
              {{ game.status === 'active' ? 'LIVE' : 'COMPLETED' }}
            </v-chip>
          </div>
          <p class="st-page-subtitle st-live-subtitle">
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
            class="st-live-control-btn"
            @click="toggleAutoRefresh"
          >
            {{ autoRefresh ? 'Auto refresh' : 'Refresh off' }}
          </v-btn>
          <v-btn
            icon="mdi-refresh"
            size="small"
            variant="text"
            color="primary"
            class="st-live-control-btn"
            :loading="refreshing"
            @click="doRefresh"
          />
        </div>
      </div>

      <div v-if="loading" class="text-center py-16">
        <v-progress-circular indeterminate color="primary" size="56" />
      </div>

      <v-card v-else color="surface" rounded="xl" elevation="0" class="st-panel">
        <v-card-title class="pa-5 pb-3 d-flex align-center st-live-card-title">
          <v-icon color="secondary" class="mr-2">mdi-trophy</v-icon>
          Standings
          <v-spacer />
          <v-chip size="small" color="surface-variant" label>
            {{ leaderboard.length }} players
          </v-chip>
        </v-card-title>
        <v-card-text class="pa-0">
          <transition-group name="standings-shift" tag="div">
            <div
              v-for="entry in leaderboard"
              :key="entry.player_id"
              class="d-flex align-center px-5 py-3 standings-row st-live-row"
              :class="{
                'standings-row-updated': changedPlayerIds.includes(entry.player_id),
                'standings-row-rise': movementByPlayer[entry.player_id] > 0,
                'standings-row-drop': movementByPlayer[entry.player_id] < 0,
              }"
            >
              <div class="rank-badge mr-3" :class="`rank-${entry.rank}`">
                <PlaceMedal v-if="entry.final_rank" :rank="entry.final_rank" />
                <v-icon
                  v-else-if="entry.rank <= 3"
                  :color="['secondary', 'grey-lighten-2', 'amber-darken-3'][entry.rank - 1]"
                  size="18"
                >mdi-crown</v-icon>
                <span v-else class="text-caption font-weight-bold text-medium-emphasis">
                  {{ entry.rank }}
                </span>
              </div>

              <v-avatar :color="entry.avatar_color" size="40" rounded="lg" class="mr-3">
                <span class="st-avatar-initial-md">
                  {{ initials(entry.player_name) }}
                </span>
              </v-avatar>

              <div class="flex-grow-1">
                <div class="text-body-1 st-player-name d-flex align-center gap-2 flex-wrap">
                  <span>{{ entry.player_name }}</span>
                  <v-chip
                    v-if="movementByPlayer[entry.player_id] > 0"
                    size="small"
                    color="success"
                    variant="tonal"
                    label
                    class="movement-chip"
                  >
                    <v-icon size="14" start>mdi-arrow-up-bold</v-icon>
                    +{{ movementByPlayer[entry.player_id] }}
                  </v-chip>
                  <v-chip
                    v-else-if="movementByPlayer[entry.player_id] < 0"
                    size="small"
                    color="error"
                    variant="tonal"
                    label
                    class="movement-chip"
                  >
                    <v-icon size="14" start>mdi-arrow-down-bold</v-icon>
                    {{ movementByPlayer[entry.player_id] }}
                  </v-chip>
                </div>
                <div class="st-player-meta">
                  {{ entry.rounds_played }} rounds played · {{ entry.times_bidder }} times bid
                  <span v-if="entry.times_bidder > 0">
                    ({{ Math.round((entry.bids_won / entry.times_bidder) * 100) }}% win rate)
                  </span>
                </div>
              </div>

              <v-chip
                :color="entry.current_score >= 0 ? 'success' : 'error'"
                size="small"
                label
                class="font-weight-black st-score-chip"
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
import PlaceMedal from '@/components/PlaceMedal.vue'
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
  min-height: 72px;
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
  font-weight: 700;
  animation: movement-pop 0.35s ease;
}

.st-live-title {
  line-height: 1.2;
}

.st-live-subtitle {
  font-size: 1rem;
  line-height: 1.45;
}

.st-live-card-title {
  font-size: 1.16rem;
  font-weight: 800;
}

.st-player-name {
  color: var(--st-text);
  font-weight: 700;
  line-height: 1.35;
}

.st-player-meta {
  margin-top: 2px;
  font-size: 0.95rem;
  color: var(--st-text-muted);
  line-height: 1.4;
}

.st-score-chip {
  min-width: 76px;
  min-height: 36px;
  justify-content: center;
  font-size: 1rem;
  letter-spacing: 0;
  padding-inline: 12px;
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
  width: 34px;
  height: 34px;
  border-radius: 12px;
  display: grid;
  place-items: center;
  background: rgba(var(--st-primary-rgb), 0.08);
}

@media (max-width: 600px) {
  .st-live-container {
    padding: 14px !important;
  }

  .st-header-row {
    margin-bottom: 14px;
    gap: 10px;
  }

  .st-live-title {
    font-size: clamp(1.55rem, 1.22rem + 1.6vw, 1.95rem);
  }

  .st-live-subtitle {
    font-size: 1rem;
  }

  .st-live-control-btn {
    min-height: 44px;
    font-weight: 700;
  }

  .standings-row {
    align-items: flex-start;
  }

  .rank-badge {
    width: 36px;
    height: 36px;
  }

  .st-avatar-initial-md {
    font-size: 13px;
  }

  .st-player-name {
    font-size: 1.08rem;
  }

  .st-player-meta {
    margin-top: 4px;
    font-size: 0.98rem;
  }

  .st-score-chip {
    min-width: 84px;
    min-height: 40px;
    font-size: 1.06rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .standings-row,
  .standings-shift-move,
  .standings-shift-enter-active,
  .standings-shift-leave-active,
  .movement-chip,
  .standings-row-rise,
  .standings-row-drop {
    animation: none !important;
    transition: none !important;
  }
}
</style>
