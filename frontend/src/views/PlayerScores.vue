<template>
  <v-container fluid class="pa-0 live-scores-root">

    <!-- ── Loading ─────────────────────────────────────────── -->
    <div v-if="loading" class="d-flex align-center justify-center full-height-center">
      <div class="text-center">
        <v-progress-circular indeterminate color="primary" size="64" width="5" />
        <div class="mt-4 text-medium-emphasis">Loading scores…</div>
      </div>
    </div>

    <!-- ── Focus mode (single player fullscreen) ──────────── -->
    <transition name="focus-slide">
      <div v-if="focusPlayer" class="focus-overlay" @click.self="focusPlayer = null">
        <div class="focus-card" :style="`--player-color:${focusPlayer.avatar_color}`">

          <!-- close -->
          <v-btn icon="mdi-close" aria-label="Close player details" variant="text" color="primary"
            class="focus-close" @click="focusPlayer = null" />

          <!-- Rank badge -->
          <div class="focus-rank">
            <PlaceMedal :rank="focusPlayer.final_rank || focusPlayer.rank" class="focus-medal" />
          </div>

          <!-- Avatar -->
          <div class="focus-avatar-wrap">
            <div class="focus-glow-ring">
              <v-avatar :color="focusPlayer.avatar_color" size="120" rounded="xl">
                <span class="focus-avatar-initial">
                  {{ initials(focusPlayer.player_name) }}
                </span>
              </v-avatar>
            </div>
          </div>

          <!-- Name -->
          <div class="focus-name">{{ focusPlayer.player_name }}</div>

          <v-chip
            v-if="focusPlayer.rank_title"
            class="mt-2"
            :color="focusPlayer.badge_color || 'primary'"
            variant="tonal"
            label
            :prepend-icon="focusPlayer.badge_icon || 'mdi-trophy-outline'"
          >
            {{ focusPlayer.rank_title }} Rank · {{ focusPlayer.trophy_count || 0 }} trophies
          </v-chip>

          <!-- Score -->
          <div class="focus-score" :class="focusPlayer.current_score >= 0 ? 'score-pos' : 'score-neg'">
            {{ focusPlayer.current_score >= 0 ? '+' : '' }}{{ focusPlayer.current_score }}
          </div>
          <div class="focus-score-label">TOTAL SCORE</div>

          <!-- Stats row -->
          <div class="focus-stats">
            <div class="focus-stat-box">
              <div class="focus-stat-val">{{ focusPlayer.rounds_played }}</div>
              <div class="focus-stat-lbl">Rounds</div>
            </div>
            <div class="focus-stat-box">
              <div class="focus-stat-val">{{ focusPlayer.times_bidder }}</div>
              <div class="focus-stat-lbl">As Bidder</div>
            </div>
            <div class="focus-stat-box">
              <div class="focus-stat-val text-success">{{ focusPlayer.bids_won }}</div>
              <div class="focus-stat-lbl">Bids Won</div>
            </div>
            <div class="focus-stat-box">
              <div class="focus-stat-val"
                :class="bidWinPct(focusPlayer) >= 50 ? 'text-success' : 'text-error'">
                {{ bidWinPct(focusPlayer) }}%
              </div>
              <div class="focus-stat-lbl">Bid Win%</div>
            </div>
          </div>

          <!-- Round history for this player -->
          <div v-if="playerRoundHistory(focusPlayer.player_id).length" class="focus-history">
            <div class="focus-history-title">ROUND HISTORY</div>
            <div class="focus-history-scroll">
              <div
                v-for="rh in playerRoundHistory(focusPlayer.player_id)"
                :key="rh.round_id"
                class="focus-history-row"
                :class="rh.score >= 0 ? 'rh-win' : 'rh-lose'"
              >
                <span class="rh-round">R{{ rh.round_number }}</span>
                <span class="rh-role">{{ rh.role }}</span>
                <span class="rh-bid">Bid {{ rh.bid_amount }}</span>
                <span class="rh-score" :class="rh.score >= 0 ? 'text-success' : 'text-error'">
                  {{ rh.score >= 0 ? '+' : '' }}{{ rh.score }}
                </span>
              </div>
            </div>
          </div>

          <!-- Game name label -->
          <div class="focus-game-name">{{ game?.name }} · Round {{ game?.current_round }}</div>
        </div>
      </div>
    </transition>

    <!-- ── Scoreboard ──────────────────────────────────────── -->
    <template v-if="!loading && game">
      <!-- Header bar -->
      <div class="scores-header">
        <v-btn icon="mdi-arrow-left" aria-label="Back to game" variant="text" color="primary"
          @click="$router.push(`/games/${gameId}`)" />
        <div class="flex-grow-1">
          <div class="d-flex align-center gap-2 flex-wrap">
            <h1 class="st-page-title">{{ game.name }}</h1>
            <v-chip :color="game.status === 'active' ? 'success' : 'grey'" label size="x-small">
              {{ game.status === 'active' ? 'LIVE' : 'COMPLETED' }}
            </v-chip>
          </div>
          <div class="text-caption text-medium-emphasis">
            Round {{ game.current_round }} · {{ leaderboard.length }} players
            <span v-if="lastRefresh"> · Updated {{ lastRefresh }}</span>
          </div>
        </div>

        <div class="d-flex align-center gap-2">
          <v-menu v-if="activeGames.some(match => String(match.id) !== String(gameId))">
            <template #activator="{ props }">
              <v-btn v-bind="props" size="small" append-icon="mdi-chevron-down" variant="text">Switch game</v-btn>
            </template>
            <v-list>
              <v-list-item v-for="match in activeGames" :key="match.id" :title="match.name"
                :subtitle="'Round ' + match.current_round" :active="String(match.id) === String(gameId)"
                @click="selectGame(match.id)" />
            </v-list>
          </v-menu>
          <v-btn
            :color="autoRefresh ? 'primary' : 'grey'"
            :variant="autoRefresh ? 'tonal' : 'text'"
            size="small"
            rounded="pill"
            :prepend-icon="autoRefresh ? 'mdi-refresh-auto' : 'mdi-refresh'"
            @click="toggleAutoRefresh"
          >
            {{ autoRefresh ? 'Auto' : 'Refresh' }}
          </v-btn>
          <v-btn icon="mdi-refresh" aria-label="Refresh scores" size="small" variant="text" color="primary"
            :loading="refreshing" @click="doRefresh" />
        </div>
      </div>

      <PlayOrder v-if="game.status === 'active'" :players="game.players" :round-number="game.current_round + 1" class="mx-4 mt-3" />
      <v-btn v-else class="ma-4" color="primary" prepend-icon="mdi-medal" @click="winnerDialog = true">Show winners</v-btn>
      <GameResults v-model="winnerDialog" v-model:reveal="reveal" :game="game" :leaderboard="leaderboard" :rounds="rounds" />

      <div class="match-summary">
        <span v-if="rounds.length">{{ bidsWon }} of {{ rounds.length }} bids won</span>
        <span v-if="latestEvent"><b>{{ latestEvent.title }}</b> {{ latestEvent.subtitle }}</span>
      </div>

      <!-- Player cards grid -->
      <div class="scores-grid pa-4">
        <button
          v-for="(entry, idx) in leaderboard"
          :key="entry.player_id"
          class="playing-card"
          type="button"
          :class="{ 'pcard-leader': rounds.length && Number(entry.rank) === 1, 'pcard-flash': flashedPlayers.has(String(entry.player_id)) }"
          :style="{ '--suit-color': [1, 2].includes(idx % 4) ? 'rgb(var(--v-theme-error))' : 'var(--st-text)' }"
          @click="openFocus(entry)"
        >
          <!-- Top-left corner -->
          <div class="pc-corner pc-tl">
            <div class="pc-corner-rank">{{ cornerRank(idx) }}</div>
            <div class="pc-corner-suit">{{ SUITS[idx % 4] }}</div>
          </div>

          <!-- Bottom-right corner (rotated 180°) -->
          <div class="pc-corner pc-br">
            <div class="pc-corner-rank">{{ cornerRank(idx) }}</div>
            <div class="pc-corner-suit">{{ SUITS[idx % 4] }}</div>
          </div>

          <!-- Card body -->
          <div class="pc-body">
            <PlaceMedal v-if="entry.final_rank" :rank="entry.final_rank" label />
            <!-- Name -->
            <div class="pc-name">{{ entry.player_name }}</div>

            <!-- Score -->
            <div class="pc-score" :class="entry.current_score >= 0 ? 'score-pos' : 'score-neg'">
              {{ entry.current_score >= 0 ? '+' : '' }}{{ entry.current_score }}
            </div>

            <!-- Last round trend -->
            <div v-if="lastRoundDelta(entry.player_id) !== null" class="pc-trend">
              <v-icon
                :color="lastRoundDelta(entry.player_id) >= 0 ? 'success' : 'error'"
                size="13"
              >{{ lastRoundDelta(entry.player_id) >= 0 ? 'mdi-trending-up' : 'mdi-trending-down' }}</v-icon>
              <span
                class="font-weight-bold ml-1"
                :class="lastRoundDelta(entry.player_id) >= 0 ? 'text-success' : 'text-error'"
              >{{ lastRoundDelta(entry.player_id) >= 0 ? '+' : '' }}{{ lastRoundDelta(entry.player_id) }}</span>
            </div>

            <!-- Mini stats -->
            <div class="pc-stats">
              <div class="pc-stat">
                <span class="pc-stat-val">{{ entry.rounds_played }}</span>
                <span class="pc-stat-lbl">Rounds</span>
              </div>
              <div class="pc-stat">
                <span class="pc-stat-val">{{ entry.times_bidder }}</span>
                <span class="pc-stat-lbl">Bids</span>
              </div>
              <div v-if="entry.times_bidder > 0" class="pc-stat">
                <span class="pc-stat-val" :class="bidWinPct(entry) >= 50 ? 'text-success' : 'text-error'">{{ bidWinPct(entry) }}%</span>
                <span class="pc-stat-lbl">Bid%</span>
              </div>
            </div>
          </div>
        </button>
      </div>

      <div class="pa-4 pt-0">
        <v-card color="surface" rounded="xl" elevation="0" class="st-panel">
          <v-card-title class="pa-4 pb-2 d-flex align-center">
            <v-icon color="secondary" size="18" class="mr-2">mdi-bullhorn-outline</v-icon>
            Live Feed
            <v-spacer />
            <v-chip size="x-small" color="primary" variant="tonal" label>{{ liveEvents.length }}</v-chip>
          </v-card-title>
          <v-card-text class="pa-4 pt-0">
            <div class="live-feed">
              <div
                v-for="event in liveEvents"
                :key="event.id"
                class="live-feed-item"
                :class="`feed-${event.type || 'generic'}`"
              >
                <v-icon size="16" class="mr-2" :color="event.color || 'primary'">
                  {{ event.icon || 'mdi-circle' }}
                </v-icon>
                <div class="flex-grow-1">
                  <div class="text-body-2 font-weight-medium">{{ event.title }}</div>
                  <div class="text-caption text-medium-emphasis">{{ event.subtitle }}</div>
                </div>
                <div class="text-caption text-medium-emphasis">{{ eventLabel(event) }}</div>
              </div>
            </div>
          </v-card-text>
        </v-card>
      </div>

      <!-- Score sparkline per player -->
      <div class="pa-4 pt-0">
        <v-card color="surface" rounded="xl" elevation="0" class="st-panel">
          <v-card-title class="pa-4 pb-2 d-flex align-center">
            <v-icon color="info" size="18" class="mr-2">mdi-chart-line</v-icon>
            Score Progression
          </v-card-title>
          <v-card-text class="pa-3 pt-0">
            <apexchart
              v-if="chartData.series.length && rounds.length"
              type="line"
              height="220"
              :options="chartOptions"
              :series="chartData.series"
            />
            <div v-else class="text-center py-8 text-medium-emphasis text-caption">
              Chart appears after the first round
            </div>
          </v-card-text>
        </v-card>
      </div>

    </template>
  </v-container>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useTheme } from 'vuetify'
import { gamesAPI, playersAPI } from '@/api'
import PlayOrder from '@/components/PlayOrder.vue'
import GameResults from '@/components/GameResults.vue'
import PlaceMedal from '@/components/PlaceMedal.vue'
import { buildChartSeries } from '@/utils/scoring'

const route  = useRoute()
const router = useRouter()
const theme  = useTheme()
const gameId = ref(route.params.id)

const loading     = ref(true)
const refreshing  = ref(false)
const game        = ref(null)
const leaderboard = ref([])
const rounds      = ref([])
const activeGames = ref([])
const liveEvents  = ref([])
const focusPlayer = ref(null)
const winnerDialog = ref(false)
const reveal = ref('')
const lastRefresh = ref(null)
const autoRefresh = ref(true)
const flashedPlayers = ref(new Set())
const latestEvent = ref(null)
let   refreshTimer = null
let   eventSource  = null
let   flashTimer   = null

function initials(n = '') { return n.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() }

const SUITS       = ['♠', '♥', '♦', '♣']
function cornerRank(idx) {
  const labels = ['A','2','3','4','5','6','7','8','9','10','J','Q','K']
  return labels[idx] ?? String(idx + 1)
}

function bidWinPct(e) {
  return e.times_bidder > 0 ? Math.round(e.bids_won / e.times_bidder * 100) : 0
}

const isDarkMode = computed(() => theme.global.name.value === 'supertrump-dark')

const bidsWon = computed(() => rounds.value.filter(round => round.bid_won).length)

function eventLabel(event) {
  if (!event) return 'Idle'
  if (event.type === 'round_won') return 'Bid Won'
  if (event.type === 'round_lost') return 'Bid Lost'
  if (event.type === 'round_deleted') return 'Undo Round'
  if (event.type === 'game_completed') return 'Congratulations'
  if (event.type === 'game_created') return 'Match Live'
  return 'Update'
}

// Per-player round-by-round score history built from rounds data
function playerRoundHistory(playerId) {
  const history = []
  for (const r of rounds.value) {
    const participant = (r.participants || []).find(p => p.player_id === playerId)
    if (participant) {
      history.push({
        round_id:     r.id,
        round_number: r.round_number,
        bid_amount:   r.bid_amount,
        role:         participant.role,
        score:        participant.score,
      })
    }
  }
  return history.sort((a, b) => b.round_number - a.round_number)
}

// Delta from last round for trend arrow
function lastRoundDelta(playerId) {
  if (!rounds.value.length) return null
  const lastRound = rounds.value[rounds.value.length - 1]
  const p = (lastRound?.participants || []).find(p => p.player_id === playerId)
  return p ? p.score : null
}

function openFocus(entry) {
  focusPlayer.value = entry
}

function selectGame(id) {
  const nextId = String(id)
  if (nextId === String(gameId.value)) return
  router.push(`/games/${nextId}/live`)
}

function mergePlayerMeta(rows, players) {
  const metaById = new Map((players || []).map((player) => [String(player.id), player]))
  return rows.map((row) => {
    const meta = metaById.get(String(row.player_id))
    return meta ? { ...meta, ...row } : row
  })
}

function pushLiveEvent(event) {
  liveEvents.value = [event, ...liveEvents.value.filter((item) => item.id !== event.id)].slice(0, 8)
  latestEvent.value = event

  const updatedIds = []
  if (event.round?.participants) {
    for (const participant of event.round.participants) {
      updatedIds.push(String(participant.player_id))
    }
  }
  if (event.bidder_id) {
    updatedIds.push(String(event.bidder_id))
  }

  if (flashTimer) clearTimeout(flashTimer)
  flashedPlayers.value = new Set(updatedIds)
  flashTimer = setTimeout(() => {
    flashedPlayers.value = new Set()
  }, 1400)
}

function disconnectStream() {
  if (eventSource) {
    eventSource.close()
    eventSource = null
  }
}

function connectStream() {
  disconnectStream()
  if (!gameId.value) return

  eventSource = new EventSource(`/api/games/${gameId.value}/stream`)
  eventSource.addEventListener('snapshot', (event) => {
    try {
      const payload = JSON.parse(event.data)
      if (Array.isArray(payload.history)) {
        liveEvents.value = payload.history.slice().reverse().slice(0, 8)
        latestEvent.value = liveEvents.value[0] || null
      }
    } catch {}
  })

  eventSource.addEventListener('event', async (event) => {
    try {
      const payload = JSON.parse(event.data)
      pushLiveEvent(payload)
      await fetchAll(true)
    } catch {}
  })

  eventSource.onerror = () => {
    latestEvent.value = {
      type: 'connection',
      title: 'Live stream reconnecting',
      subtitle: 'The scoreboard will keep refreshing in the background.',
      icon: 'mdi-wifi-strength-alert-outline',
      color: 'warning',
    }
  }
}

// Chart
const chartData = computed(() => {
  if (!game.value || !rounds.value.length) return { series: [], colors: [], categories: [] }
  return buildChartSeries(game.value.players || [], rounds.value)
})

const chartOptions = computed(() => ({
  chart:   { background: 'transparent', toolbar: { show: false }, animations: { enabled: false } },
  theme:   { mode: isDarkMode.value ? 'dark' : 'light' },
  colors:  chartData.value.colors,
  stroke:  { curve: 'smooth', width: 2 },
  markers: { size: 3 },
  xaxis:   { categories: chartData.value.categories, labels: { style: { colors: isDarkMode.value ? '#A8B4C7' : '#64748B', fontSize: '10px' } } },
  yaxis:   { labels: { style: { colors: isDarkMode.value ? '#A8B4C7' : '#64748B', fontSize: '10px' }, formatter: v => (v >= 0 ? `+${v}` : `${v}`) } },
  grid:    { borderColor: isDarkMode.value ? '#27324A' : '#D6E6FF' },
  legend:  { labels: { colors: isDarkMode.value ? '#E7EDF8' : '#1E3A8A' }, fontSize: '11px' },
  tooltip: { theme: isDarkMode.value ? 'dark' : 'light' },
}))

async function fetchAll(quiet = false) {
  const requestedId = gameId.value
  if (!quiet) loading.value = true
  else refreshing.value = true
  try {
    const [gRes, lRes, rRes, pRes, aRes] = await Promise.all([
      gamesAPI.get(gameId.value),
      gamesAPI.leaderboard(gameId.value),
      gamesAPI.rounds(gameId.value),
      playersAPI.getAll(),
      gamesAPI.getAll({ status: 'active' }),
    ])
    if (requestedId !== gameId.value) return
    game.value        = gRes.data
    leaderboard.value = mergePlayerMeta(lRes.data, pRes.data)
    rounds.value      = rRes.data
    activeGames.value = aRes.data
    lastRefresh.value = new Date().toLocaleTimeString()

    // Update focusPlayer if it was open
    if (focusPlayer.value) {
      const updated = leaderboard.value.find(e => e.player_id === focusPlayer.value.player_id)
      if (updated) {
        focusPlayer.value = updated
      }
    }

    if (game.value?.status === 'completed') {
      autoRefresh.value = false
      stopAutoRefresh()
    }
  } finally {
    loading.value    = false
    refreshing.value = false
  }
}

async function doRefresh() { await fetchAll(true) }

function startAutoRefresh() {
  stopAutoRefresh()
  refreshTimer = setInterval(() => fetchAll(true), 12000)
}
function stopAutoRefresh() {
  if (refreshTimer) { clearInterval(refreshTimer); refreshTimer = null }
}
function toggleAutoRefresh() {
  autoRefresh.value = !autoRefresh.value
  autoRefresh.value ? startAutoRefresh() : stopAutoRefresh()
}

onMounted(async () => {
  await fetchAll()
  connectStream()
  if (autoRefresh.value) startAutoRefresh()
})
onUnmounted(() => {
  stopAutoRefresh()
  disconnectStream()
  if (flashTimer) clearTimeout(flashTimer)
})

watch(game, (current, previous) => {
  if (current?.id === previous?.id && previous?.status === 'active' && current?.status === 'completed') {
    focusPlayer.value = null
    reveal.value = 'silent'
    winnerDialog.value = true
  }
})

watch(() => route.params.id, async (nextId) => {
  if (!nextId) return
  disconnectStream()
  stopAutoRefresh()
  autoRefresh.value = true
  winnerDialog.value = false
  gameId.value = nextId
  focusPlayer.value = null
  liveEvents.value = []
  latestEvent.value = null
  await fetchAll()
  connectStream()
  if (autoRefresh.value) startAutoRefresh()
})
</script>

<style scoped>
.live-scores-root {
  max-width: var(--st-page-width);
  min-height: 100vh;
  background: transparent;
  color: var(--st-text);
}

.full-height-center {
  height: 100vh;
}

.match-summary {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 6px;
  padding: 14px 16px 0;
  font-size: .85rem;
  color: var(--st-text-muted);
}

.scores-header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px 10px;
  background: var(--st-surface);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--st-border);
  position: sticky;
  top: var(--v-layout-top);
  z-index: 10;
}

.scores-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}

@media (min-width: 600px) {
  .scores-grid { grid-template-columns: repeat(3, 1fr); gap: 16px; }
}

@media (min-width: 960px) {
  .scores-grid { grid-template-columns: repeat(4, 1fr); }
}

.playing-card {
  position: relative;
  min-height: 190px;
  border-radius: var(--st-radius-card);
  background: var(--st-surface);
  border: 1px solid var(--st-border-strong);
  cursor: pointer;
  display: flex;
  flex-direction: column;
}
.playing-card:hover { border-color: rgb(var(--v-theme-primary)); }
.pcard-leader { box-shadow: inset 0 0 0 2px rgb(var(--v-theme-primary)); }

.pcard-flash {
  animation: card-flash 1.1s ease;
  box-shadow: 0 0 0 2px rgba(var(--st-primary-rgb), 0.16), 0 18px 28px rgba(15, 23, 42, 0.18);
}

.pc-corner {
  position: absolute;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1px;
  z-index: 2;
  pointer-events: none;
}

.pc-tl { top: 10px; left: 11px; }
.pc-br { bottom: 10px; right: 11px; transform: rotate(180deg); }

.pc-corner-rank {
  font-size: 1.05rem;
  font-weight: 900;
  line-height: 1;
  color: var(--suit-color);
}

.pc-corner-suit {
  font-size: 0.8rem;
  line-height: 1.1;
  color: var(--suit-color);
  opacity: 0.9;
}

.pc-body {
  position: relative;
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 32px 14px;
  gap: 5px;
  z-index: 1;
}

.pc-name {
  font: bold 1.2rem var(--st-font-display);
  font-weight: 700;
  color: rgb(var(--v-theme-on-surface));
  text-align: center;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  line-height: 1.25;
  word-break: break-word;
  max-width: 100%;
  z-index: 1;
}

.pc-score {
  font-size: 1.9rem;
  font-weight: 900;
  letter-spacing: -1.5px;
  line-height: 1;
  z-index: 1;
}

.score-pos { color: rgb(var(--v-theme-success)); }
.score-neg { color: rgb(var(--v-theme-error)); }

.pc-trend {
  display: flex;
  align-items: center;
  font-size: 11px;
  font-weight: 700;
  z-index: 1;
}

.pc-stats {
  display: flex;
  gap: 5px;
  justify-content: center;
  flex-wrap: wrap;
  margin-top: 4px;
  z-index: 1;
}

.pc-stat {
  display: flex;
  flex-direction: column;
  align-items: center;
  background: var(--st-soft-fill);
  border-radius: 7px;
  padding: 4px 7px;
  min-width: 34px;
}

.pc-stat-val {
  font-size: 0.72rem;
  font-weight: 800;
  color: rgb(var(--v-theme-on-surface));
  line-height: 1.3;
}

.pc-stat-lbl {
  font-size: 7px;
  color: rgba(var(--v-theme-on-surface), 0.45);
  letter-spacing: 0.5px;
  text-transform: uppercase;
}

.live-feed {
  display: grid;
  gap: 10px;
}

.live-feed-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  border-radius: 14px;
  background: var(--st-soft-fill);
  border: 1px solid var(--st-border);
  animation: feed-pop 0.32s ease;
}

.feed-round_won {
  border-color: rgba(22, 163, 74, 0.2);
}

.feed-round_lost {
  border-color: rgba(220, 38, 38, 0.2);
}

.feed-game_completed {
  border-color: rgba(var(--st-secondary-rgb), 0.24);
}

.focus-overlay {
  position: fixed;
  inset: 0;
  z-index: 200;
  background: rgba(15, 23, 42, 0.55);
  backdrop-filter: blur(10px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}

.focus-card {
  position: relative;
  width: 100%;
  max-width: 420px;
  max-height: 90vh;
  overflow-y: auto;
  border-radius: 24px;
  background: linear-gradient(160deg, var(--st-surface) 0%, var(--st-surface-elevated) 60%, color-mix(in srgb, var(--st-surface-elevated) 80%, var(--st-bg)) 100%);
  border: 2px solid var(--player-color);
  box-shadow: 0 0 60px rgba(15, 23, 42, 0.22), 0 0 24px color-mix(in srgb, var(--player-color) 24%, transparent);
  padding: 28px 24px 24px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  animation: focus-in 0.3s cubic-bezier(.34, 1.56, .64, 1) both;
}

@keyframes focus-in {
  from { transform: scale(0.85); opacity: 0; }
  to { transform: scale(1); opacity: 1; }
}

@keyframes live-rise {
  from { transform: translateY(-6px); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
}

@keyframes card-flash {
  0% { transform: translateY(0) scale(1); }
  35% { transform: translateY(-4px) scale(1.02); }
  100% { transform: translateY(0) scale(1); }
}

@keyframes feed-pop {
  from { transform: translateX(6px); opacity: 0; }
  to { transform: translateX(0); opacity: 1; }
}

.focus-close {
  position: absolute;
  top: 12px;
  right: 12px;
}

.focus-rank {
  font-size: 2.2rem;
  line-height: 1;
}

.focus-medal {
  font-size: 2.2rem;
}

.focus-glow-ring {
  padding: 4px;
  border-radius: 20px;
  background: linear-gradient(135deg, var(--player-color), rgb(var(--st-primary-rgb)), rgb(var(--st-secondary-rgb)));
}

.focus-avatar-initial {
  font-size: 2.4rem;
  font-weight: 900;
  color: var(--st-avatar-initial);
}

.focus-name {
  font-size: 1.8rem;
  font-weight: 800;
  color: rgb(var(--v-theme-on-surface));
  text-shadow: 0 2px 10px rgba(15, 23, 42, 0.1);
  line-height: 1.1;
}

.focus-score {
  font-size: 4.5rem;
  font-weight: 900;
  letter-spacing: -3px;
  line-height: 1;
}

.focus-score-label {
  font-size: 11px;
  letter-spacing: 3px;
  color: rgba(var(--v-theme-on-surface), 0.42);
  margin-top: -8px;
}

.focus-stats {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
  width: 100%;
}

.focus-stat-box {
  background: var(--st-soft-fill);
  border-radius: 10px;
  padding: 8px 4px;
}

.focus-stat-val {
  font-size: 1.15rem;
  font-weight: 800;
  color: rgb(var(--v-theme-on-surface));
}

.focus-stat-lbl {
  font-size: 9px;
  color: rgba(var(--v-theme-on-surface), 0.46);
  letter-spacing: 1px;
  text-transform: uppercase;
}

.focus-history {
  width: 100%;
  text-align: left;
}

.focus-history-title {
  font-size: 10px;
  letter-spacing: 3px;
  color: rgba(var(--v-theme-on-surface), 0.45);
  margin-bottom: 8px;
  padding-left: 2px;
}

.focus-history-scroll {
  display: flex;
  flex-direction: column;
  gap: 5px;
  max-height: 200px;
  overflow-y: auto;
}

.focus-history-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  border-radius: 8px;
  font-size: 12px;
}

.rh-win {
  background: rgba(22, 163, 74, 0.08);
  border: 1px solid rgba(22, 163, 74, 0.16);
}

.rh-lose {
  background: rgba(220, 38, 38, 0.08);
  border: 1px solid rgba(220, 38, 38, 0.16);
}

.rh-round {
  font-weight: 700;
  color: rgba(var(--v-theme-on-surface), 0.55);
  width: 24px;
}

.rh-role {
  font-size: 10px;
  color: rgba(var(--v-theme-on-surface), 0.45);
  width: 48px;
  text-transform: capitalize;
}

.rh-bid {
  color: rgba(var(--v-theme-on-surface), 0.55);
  flex-grow: 1;
}

.rh-score {
  font-weight: 800;
  font-size: 13px;
}

.focus-game-name {
  font-size: 10px;
  letter-spacing: 2px;
  color: rgba(var(--v-theme-on-surface), 0.34);
  text-transform: uppercase;
}

.focus-slide-enter-active,
.focus-slide-leave-active {
  transition: opacity 0.2s ease;
}

.focus-slide-enter-from,
.focus-slide-leave-to {
  opacity: 0;
}
@media (max-width: 599px) {
  .scores-header { position: static; flex-wrap: wrap; gap: 6px; padding: 10px 12px; }
  .scores-header > .flex-grow-1 { flex: 1 1 calc(100% - 60px); }
  .scores-header > div:last-child { margin-left: auto; }
  .scores-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; padding: 12px !important; }
  .playing-card { min-height: 0; }
  .pc-body { padding: 38px 5px 26px; }
  .pc-name { font-size: 1rem; }
  .pc-stat { padding-inline: 4px; min-width: 29px; }
  .pc-br { right: 5px; bottom: 4px; }
  .pc-br .pc-corner-suit { display: none; }
  .pc-tl { top: 7px; left: 7px; }
  .focus-card { padding-inline: 14px; max-height: 92dvh; overflow-y: auto; }
  .focus-stats { grid-template-columns: 1fr 1fr; }
}
</style>
