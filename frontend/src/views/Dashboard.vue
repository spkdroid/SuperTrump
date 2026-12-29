<template>
  <v-container fluid class="pa-6">
    <div class="st-page-shell">
      <header class="st-header-row">
        <h1 class="st-page-title">Scorebook</h1>
        <v-spacer />
        <v-btn color="primary" prepend-icon="mdi-plus" to="/games?new=1" rounded="lg">New Game</v-btn>
      </header>
      <v-progress-linear v-if="loading" indeterminate color="primary" />
      <div v-else class="spread">
        <div class="column">
          <section class="games st-panel">
            <div class="felt">
              <div>
                <div v-if="current" class="kicker">In play</div>
                <h2>{{ current?.name || 'Start a game' }}</h2>
                <p v-if="current">{{ current.num_players }} players · {{ current.current_round }} {{ current.current_round === 1 ? 'round' : 'rounds' }} played</p>
                <p v-else-if="stats.total_players < 3">Add at least three players to start scoring.</p>
                <p v-else>Choose players in clockwise order, starting with the dealer.</p>
                <router-link v-if="!current && stats.total_players < 3" class="resume" to="/players">
                  Add players <v-icon size="18">mdi-arrow-right</v-icon>
                </router-link>
                <router-link v-else class="resume" :to="current ? '/games/' + current.id : '/games?new=1'">
                  {{ current ? 'Open game' : 'Choose players' }} <v-icon size="18">mdi-arrow-right</v-icon>
                </router-link>
              </div>
              <img src="@/assets/hand.svg" alt="" />
            </div>
            <div v-if="current" class="scores">
              <div class="section-title">
                <h3>{{ current.current_round ? 'Standings' : 'Seat order' }}</h3>
                <router-link :to="'/games/' + current.id + '/live'">Live scores <v-icon size="16">mdi-arrow-top-right</v-icon></router-link>
              </div>
              <ol>
                <li v-for="(player, index) in table" :key="player.id" :class="{ leading: current.current_round && player.position === 1 }">
                  <span>{{ player.position }}</span>
                  <b>{{ player.name }}</b>
                  <strong v-if="current.current_round" :class="{ 'text-error': player.current_score < 0 }">{{ formatScore(player.current_score) }}</strong>
                  <small v-else>{{ index === 0 ? 'First dealer' : index === 1 ? 'Bids first' : '' }}</small>
                </li>
              </ol>
            </div>
            <router-link v-for="game in activeGames.slice(1)" :key="game.id" :to="'/games/' + game.id" class="other-game">
              <b>{{ game.name }}</b><small>Round {{ game.current_round }}</small><v-icon size="18">mdi-chevron-right</v-icon>
            </router-link>
            <router-link class="all-games" to="/games">All games · {{ stats.active_games }} active</router-link>
          </section>

          <section class="events st-panel">
            <div class="section-title">
              <h3>Activity</h3>
              <v-btn variant="text" color="primary" size="small" prepend-icon="mdi-refresh"
                :loading="activityLoading" @click="fetchActivity">Refresh</v-btn>
            </div>
            <div class="filters" role="group" aria-label="Filter activity">
              <button v-for="(label, key) in filters" :key="key" :aria-pressed="activityFilter === key"
                @click="activityFilter = key">{{ label }}</button>
            </div>
            <p v-if="!filteredActivityEvents.length" class="empty">No activity to show.</p>
            <component :is="event.route ? 'router-link' : 'div'" v-for="event in filteredActivityEvents"
              :key="event.id" :to="event.route" class="event">
              <v-icon size="19">{{ event.icon || 'mdi-bell-outline' }}</v-icon>
              <div><b>{{ event.title }}</b><small>{{ event.subtitle }}</small></div>
              <small>{{ relativeTime(event.occurred_at) }}</small>
            </component>
          </section>
        </div>
        <div class="column">
          <section class="leaders st-panel">
            <div class="section-title">
              <h3>Leaderboard</h3>
              <router-link to="/leaderboard">View all <v-icon size="16">mdi-chevron-right</v-icon></router-link>
            </div>
            <p v-if="!topPlayers.length" class="empty">Finish a game to see the all-time standings.</p>
            <ol v-else>
              <li v-for="player in topPlayers" :key="player.id">
                <PlaceMedal :rank="player.rank" />
                <div>
                  <b>{{ player.name }}</b>
                  <small>{{ player.games_played }} {{ player.games_played === 1 ? 'game' : 'games' }} · {{ Number(player.win_rate) }}% win rate</small>
                </div>
                <strong>{{ formatScore(player.total_score) }}</strong>
              </li>
            </ol>
            <dl>
              <div><dt>Players</dt><dd>{{ stats.total_players }}</dd></div>
              <div><dt>Rounds</dt><dd>{{ stats.total_rounds }}</dd></div>
              <div><dt>Avg. bid</dt><dd>{{ stats.avg_bid ? Number(stats.avg_bid).toFixed(1) : '—' }}</dd></div>
            </dl>
          </section>

          <section class="guide st-panel">
            <div class="section-title"><h3>Scoring guide</h3></div>
            <table>
              <thead><tr><th>Bid</th><th>Bidder</th><th>Each partner</th></tr></thead>
              <tbody>
                <tr><td>28–39</td><td>± bid</td><td>± ½ bid</td></tr>
                <tr><td>40–55</td><td>+bid / −2× bid</td><td>± ½ bid</td></tr>
                <tr><td>Initial 56</td><td>+112 / −224</td><td>+56 / −28</td></tr>
                <tr><td>Upgraded 56</td><td>+84 / −168</td><td>+28 / −28</td></tr>
              </tbody>
            </table>
            <small>Win / loss · For partners, round half the bid down. The last round doubles all scores.</small>
          </section>
        </div>
      </div>
    </div>
  </v-container>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import PlaceMedal from '@/components/PlaceMedal.vue'
import { formatScore } from '@/utils/scoring'
import { activityAPI, gamesAPI, leaderboardAPI } from '@/api'
import { useAppStore } from '@/store'

const store      = useAppStore()
const loading    = ref(true)
const allGames   = ref([])
const topPlayers = ref([])
const stats      = ref({})
const activityLoading = ref(false)
const activityEvents = ref([])
const activityFilter = ref('all')

let activityPrimed = false
const seenMilestoneIds = new Set()

const activeGames = computed(() => allGames.value.filter(g => g.status === 'active').slice(0, 5))

const current = computed(() => activeGames.value[0])
const table = computed(() => {
  const players = [...(current.value?.players || [])]
  if (!current.value?.current_round) {
    return players.sort((a, b) => a.seat_number - b.seat_number).map(p => ({ ...p, position: p.seat_number }))
  }
  players.sort((a, b) => b.current_score - a.current_score)
  let position = 1
  return players.map((player, index) => {
    if (index && players[index - 1].current_score !== player.current_score) position = index + 1
    return { ...player, position }
  })
})

const filters = { all: 'All', highlights: 'Highlights', milestones: 'Milestones', mine: 'Mine' }
const filteredActivityEvents = computed(() => {
  const username = store.currentUser?.username

  return activityEvents.value.filter((event) => {
    if (activityFilter.value === 'highlights') {
      return ['high_bid_won', 'high_bid_lost', 'game_completed', 'player_hot_streak'].includes(event.type)
    }

    if (activityFilter.value === 'milestones') {
      return event.type === 'milestone'
    }

    if (activityFilter.value === 'mine') {
      if (!username) return false
      return String(event.player_name || '').toLowerCase() === String(username).toLowerCase()
    }

    return true
  }).slice(0, 20)
})

function relativeTime(value) {
  if (!value) return 'just now'
  const when = new Date(value)
  if (Number.isNaN(when.getTime())) return 'just now'

  const seconds = Math.max(1, Math.floor((Date.now() - when.getTime()) / 1000))
  if (seconds < 60) return `${seconds}s ago`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

async function fetchActivity() {
  activityLoading.value = true
  try {
    const res = await activityAPI.list({ limit: 30 })
    activityEvents.value = res.data.events || []

    const newMilestones = activityEvents.value.filter((event) => event.type === 'milestone')
    if (activityPrimed) {
      for (const event of newMilestones) {
        if (!seenMilestoneIds.has(event.id)) {
          store.notify(event.title, 'info')
          seenMilestoneIds.add(event.id)
        }
      }
    } else {
      for (const event of newMilestones) {
        seenMilestoneIds.add(event.id)
      }
      activityPrimed = true
    }
  } finally {
    activityLoading.value = false
  }
}

async function refreshSummary() {
  const [games, rankings, summary] = await Promise.all([
    gamesAPI.getAll(),
    leaderboardAPI.overall(),
    leaderboardAPI.stats(),
  ])
  allGames.value = games.data
  topPlayers.value = rankings.data.filter(player => player.games_played > 0).slice(0, 5)
  stats.value = summary.data
}

onMounted(async () => {
  try {
    await Promise.all([refreshSummary(), fetchActivity()])
  } finally {
    loading.value = false
  }
})

watch(() => store.dataRefreshToken, () => {
  if (!loading.value) return refreshSummary()
})
</script>

<style scoped>
.spread {
  display: grid;
  grid-template-columns: minmax(0, 1.55fr) minmax(350px, 1fr);
  align-items: start;
  gap: 22px;
}
section { overflow: hidden; }
.felt {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 35%;
  align-items: center;
  gap: 10px;
  padding: clamp(20px, 3vw, 34px);
  background: #104c3f;
  color: #fffaf0;
}
.felt img { width: 100%; transform: rotate(5deg); }
.kicker { color: #f1d194; font-size: .75rem; font-weight: bold; letter-spacing: .14em; text-transform: uppercase; }
h2 { font: bold clamp(1.75rem, 3vw, 2.8rem)/1.08 var(--st-font-display); margin: 8px 0; letter-spacing: -.035em; }
.felt p { font-size: .93rem; color: #daeae2; }
.resume {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  margin-top: 22px;
  padding: 12px 16px;
  background: #fffaf0;
  color: #103d33;
  font-size: .91rem;
  font-weight: 650;
  text-decoration: none;
  border-radius: 7px;
}
.resume:hover { background: #f6e3bd; }
.section-title, li, .event, .other-game { display: flex; align-items: center; gap: 14px; }
.section-title { justify-content: space-between; padding: 19px 22px 14px; }
h3 { font: bold 1.4rem var(--st-font-display); letter-spacing: -.025em; }
.section-title a, .all-games { color: rgb(var(--v-theme-primary)); font-size: .86rem; font-weight: 600; text-decoration: none; }
.section-title a:hover, .all-games:hover { text-decoration: underline; }
li, .other-game, .event {
  border-top: 1px solid var(--st-border);
  padding: 13px 22px;
  font-size: .94rem;
  text-decoration: none;
  color: var(--st-text);
}
li > span:first-child { width: 26px; text-align: center; justify-content: center; color: var(--st-text-muted); font-size: .86rem; }
b { font-weight: 600; }
li strong, li > small, .other-game small, .event > small { margin-left: auto; white-space: nowrap; }
li strong { font-size: 1.08rem; }
.scores li.leading { background: var(--st-soft-fill); }
.scores li.leading strong { color: rgb(var(--v-theme-primary)); }
.other-game, .all-games { background: var(--st-bg-soft); }
.all-games { display: block; padding: 14px 22px; border-top: 1px solid var(--st-border); }
small, .empty, dt { display: block; font-size: .81rem; color: var(--st-text-muted); line-height: 1.5; }
.empty { padding: 8px 22px 24px; font-size: .9rem; }
dl { display: flex; padding: 16px 0; border-top: 1px solid var(--st-border); }
dl div { flex: 1; text-align: center; }
dl div + div { border-left: 1px solid var(--st-border); }
dd { font-weight: bold; font-size: 1.25rem; margin-top: 2px; }
.filters { display: flex; padding: 0 20px; gap: 20px; }
.filters button { min-height: 44px; color: var(--st-text-muted); font-size: .85rem; border-bottom: 2px solid transparent; }
.filters [aria-pressed=true] { color: rgb(var(--v-theme-primary)); font-weight: bold; border-bottom-color: currentColor; }
.event { line-height: 1.45; font-size: .9rem; }
.event .v-icon { color: var(--st-text-muted); }
a.event:hover, .other-game:hover { background: var(--st-soft-fill); }
table { width: 100%; border-collapse: collapse; font-size: .86rem; }
th, td { text-align: right; padding-block: 12px; border-top: 1px solid var(--st-border); }
th { color: var(--st-text-muted); font-size: .8rem; }
tr > :first-child { text-align: left; padding-left: 20px; }
tr > :last-child { padding-right: 20px; }
.guide small { margin: 6px 20px 20px; }
.column { display: grid; gap: 22px; min-width: 0; }
@media (max-width: 859px) {
  .column { display: contents; }
  .events { order: 2; }
  .guide { order: 3; }
  .spread { grid-template-columns: minmax(0, 1fr); gap: 16px; }
  .felt img { max-width: 180px; justify-self: end; }
}
@media (max-width: 599px) {
  .section-title, li, .other-game, .event, .empty, .all-games { padding-inline: 16px; gap: 10px; }
  .filters { padding-inline: 14px; gap: 0; justify-content: space-between; }
  .filters button, table, th { font-size: .78rem; }
  tr > :first-child { padding-left: 12px; }
  tr > :last-child { padding-right: 12px; }
  .felt p { font-size: .82rem; }
  .resume { padding-inline: 12px; gap: 6px; margin-top: 16px; }
}
@media (max-width: 359px) {
  .felt { grid-template-columns: minmax(0, 1fr) 29%; padding: 16px; }
  h2 { font-size: 1.55rem; }
}
</style>
