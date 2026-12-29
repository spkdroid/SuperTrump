<template>
  <v-container fluid class="pa-6">
    <div class="st-page-shell">
      <!-- Header -->
      <div class="st-header-row">
        <div>
          <h1 class="st-page-title">Leaderboard</h1>
          <p class="st-page-subtitle">All-time rankings by trophies, then total score</p>
        </div>
      </div>

      <div v-if="loading" class="text-center py-16">
        <v-progress-circular indeterminate color="primary" size="56" />
      </div>

      <template v-else>
        <dl class="summary st-panel mb-4">
          <div v-for="stat in statCards" :key="stat.label">
            <dt>{{ stat.label }}</dt>
            <dd>{{ stat.value }}</dd>
          </div>
        </dl>

        <!-- Rankings Table -->
        <v-card color="surface" rounded="xl" elevation="0" class="st-panel">
          <v-card-title class="pa-5 pb-3 d-flex align-center">
            <v-icon color="primary" class="mr-2">mdi-format-list-numbered</v-icon>
            Rankings
          </v-card-title>
          <v-card-text class="pa-0">
            <div v-if="compact && players.length" class="rankings">
              <details v-for="player in players" :key="player.id">
                <summary>
                  <PlaceMedal :rank="player.rank" />
                  <b>{{ player.name }}</b>
                  <strong :class="player.total_score < 0 ? 'text-error' : 'text-success'">
                    {{ formatScore(player.total_score) }}
                  </strong>
                  <v-icon size="18">mdi-chevron-down</v-icon>
                </summary>
                <p>{{ player.games_played }} {{ player.games_played === 1 ? 'game' : 'games' }} ·
                  {{ player.games_won }} {{ player.games_won === 1 ? 'win' : 'wins' }} ({{ Number(player.win_rate) }}%)</p>
                <p>{{ player.rounds_played }} rounds · {{ player.rounds_as_bidder }} bids ({{ player.bidder_success_rate }}% won)</p>
                <p>{{ player.trophy_count || 0 }} trophies · {{ player.rank_title }} badge</p>
              </details>
            </div>
            <v-table v-else-if="players.length" density="comfortable" class="leaderboard-table">
            <thead>
              <tr>
                <th class="text-left pl-6">#</th>
                <th class="text-left">Player</th>
                <th class="text-right">Score</th>
                <th class="text-right">Games</th>
                <th class="text-right">Wins</th>
                <th class="text-right">Win%</th>
                <th class="text-right">Trophies</th>
                <th class="text-right">Badge</th>
                <th class="text-right">Bids</th>
                <th class="text-right">Bid%</th>
                <th class="text-right pr-6">Rounds</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="(player, idx) in players"
                :key="player.id"
                :class="{ 'top-row': idx === 0 }"
              >
                <td class="pl-6">
                  <PlaceMedal :rank="player.rank" />
                </td>
                <td>
                  <div class="d-flex align-center gap-2 py-2">
                    <v-avatar :color="player.avatar_color" size="32" rounded="lg">
                      <span class="st-avatar-initial-sm">
                        {{ initials(player.name) }}
                      </span>
                    </v-avatar>
                    <span class="text-body-2 font-weight-medium">{{ player.name }}</span>
                  </div>
                </td>
                <td class="text-right">
                  <v-chip
                    :color="player.total_score >= 0 ? 'success' : 'error'"
                    size="small"
                    label
                    class="font-weight-black"
                  >
                    {{ player.total_score >= 0 ? '+' : '' }}{{ player.total_score }}
                  </v-chip>
                </td>
                <td class="text-right text-body-2">{{ player.games_played }}</td>
                <td class="text-right text-body-2 text-success">{{ player.games_won }}</td>
                <td class="text-right text-body-2">{{ player.win_rate }}%</td>
                <td class="text-right text-body-2 font-weight-bold">{{ player.trophy_count || 0 }}</td>
                <td class="text-right">
                  <v-chip
                    v-if="player.rank_title"
                    :color="player.badge_color || 'primary'"
                    size="x-small"
                    variant="tonal"
                    label
                  >
                    {{ player.rank_title }}
                  </v-chip>
                </td>
                <td class="text-right text-body-2">{{ player.rounds_as_bidder }}</td>
                <td class="text-right text-body-2">{{ player.bidder_success_rate }}%</td>
                <td class="text-right text-body-2 pr-6">{{ player.rounds_played }}</td>
              </tr>
            </tbody>
          </v-table>
            <div v-if="!players.length" class="text-center pa-12 text-medium-emphasis">
              <v-icon size="64" class="mb-4 opacity-30">mdi-trophy-outline</v-icon>
              <div>Finish a game to see the rankings.</div>
            </div>
          </v-card-text>
        </v-card>
        <!-- Score Chart -->
        <v-card color="surface" rounded="xl" elevation="0" v-if="players.length" class="mt-4 st-panel">
          <v-card-title class="pa-5 pb-3 d-flex align-center">
            <v-icon color="info" class="mr-2">mdi-chart-bar</v-icon>
            Overall Score Comparison
          </v-card-title>
          <v-card-text>
            <apexchart
              type="bar"
              height="260"
              :options="barOptions"
              :series="barSeries"
            />
          </v-card-text>
        </v-card>
      </template>
    </div>
  </v-container>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import PlaceMedal from '@/components/PlaceMedal.vue'
import { formatScore } from '@/utils/scoring'
import { useDisplay } from 'vuetify'
import { leaderboardAPI } from '@/api'
import { useAppStore } from '@/store'

const { smAndDown: compact } = useDisplay()
const loading = ref(true)
const players = ref([])
const stats   = ref({})
const store   = useAppStore()

function initials(n = '') { return n.split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase() }

const statCards = computed(() => [
  { label: 'Players',       value: stats.value.total_players   ?? 0 },
  { label: 'Games',  value: stats.value.total_games      ?? 0 },
  { label: 'Rounds',        value: stats.value.total_rounds     ?? 0 },
  { label: 'Avg Bid',       value: stats.value.avg_bid ? Number(stats.value.avg_bid).toFixed(1) : '—' },
])

const barSeries  = computed(() => [{
  name: 'Total Score',
  data: players.value.map(p => p.total_score),
}])

const barOptions = computed(() => ({
  chart:  { background: 'transparent', toolbar: { show: false } },
  theme:  { mode: 'light' },
  colors: ['#22765f'],
  dataLabels: { enabled: false },
  xaxis:  { categories: players.value.map(p => p.name), labels: { style: { colors: '#64748B' } } },
  yaxis:  { labels: { style: { colors: '#64748B' }, formatter: v => (v >= 0 ? `+${v}` : `${v}`) } },
  grid:   { borderColor: '#DCE6F2' },
  plotOptions: {
    bar: {
      distributed: false,
      borderRadius: 6,
      columnWidth: '55%',
    },
  },
  legend:  { show: false },
  tooltip: { theme: 'light' },
}))

onMounted(async () => {
  loading.value = true
  try {
    const [lRes, sRes] = await Promise.all([
      leaderboardAPI.overall(),
      leaderboardAPI.stats(),
    ])
    players.value = lRes.data.filter(player => player.games_played > 0)
    stats.value   = sRes.data
  } finally { loading.value = false }
})

watch(() => store.dataRefreshToken, async () => {
  if (loading.value) return
  const [lRes, sRes] = await Promise.all([
    leaderboardAPI.overall(),
    leaderboardAPI.stats(),
  ])
  players.value = lRes.data.filter(player => player.games_played > 0)
  stats.value   = sRes.data
}, { flush: 'post' })
</script>

<style scoped>
.summary { display: grid; grid-template-columns: repeat(4, 1fr); padding-block: 16px; text-align: center; }
.summary div + div { border-left: 1px solid var(--st-border); }
dt { color: var(--st-text-muted); font-size: .8rem; }
dd { font-size: 1.3rem; font-weight: bold; }

.leaderboard-table thead tr th {
  background: rgba(var(--st-primary-rgb), 0.06) !important;
  color: var(--st-text-muted) !important;
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.leaderboard-table tbody tr:hover {
  background: rgba(var(--st-primary-rgb), 0.04);
}

.top-row {
  background: rgba(var(--st-primary-rgb), 0.08) !important;
}
.rankings details { border-top: 1px solid var(--st-border); padding: 0 16px; }
.rankings summary { display: grid; grid-template-columns: 32px 1fr auto 18px; gap: 8px; align-items: center; padding-block: 13px; cursor: pointer; }
.rankings summary::-webkit-details-marker { display: none; }
.rankings [open] .v-icon { transform: rotate(180deg); }
.rankings p { padding: 0 0 8px 40px; color: var(--st-text-muted); }
</style>
