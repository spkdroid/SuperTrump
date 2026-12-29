<template>
  <v-dialog v-model="open" fullscreen transition="fade-transition" aria-label="Game results">
    <div class="winner-overlay">
      <div v-if="celebrating" class="confetti" aria-hidden="true">
        <i v-for="(style, i) in confetti" :key="i" :style="style" />
      </div>
      <div class="winner-content">
        <header>
          <v-btn icon="mdi-close" aria-label="Close results" variant="text" @click="open = false" />
          <h1>{{ game.name }}</h1>
          <p>Final results</p>
        </header>
        <div class="stage" :class="{ celebrating }">
          <CheerDancer v-if="celebrating" />
          <div>
            <v-icon aria-hidden="true" size="42" class="cup">mdi-trophy-outline</v-icon>
            <small>{{ champions.length > 1 ? 'Joint winners' : 'Winner' }}</small>
            <h2 v-for="player in champions" :key="player.player_id">{{ player.player_name }}</h2>
            <strong v-if="champions.length">{{ formatScore(champions[0].current_score) }}</strong>
          </div>
          <CheerDancer v-if="celebrating" mirror />
        </div>
        <v-btn size="small" variant="outlined" rounded="lg" :aria-pressed="celebrating"
          @click="celebrating = !celebrating">
          {{ celebrating ? 'Hide celebration' : 'Play celebration' }}
        </v-btn>
        <div v-if="summary" class="mt-3">
          <v-btn rounded="lg" color="#ffdb75" :loading="summaryState === 'loading'" :disabled="!soundEnabled"
            :prepend-icon="summaryState === 'playing' ? 'mdi-stop' : 'mdi-play-circle'" @click="toggleSummary">
            {{ summaryState === 'playing' ? 'Stop summary' : 'Play game summary' }}
          </v-btn>
          <small class="mt-1" aria-live="polite">{{ summaryNote }}</small>
        </div>
        <div class="podium">
          <div v-for="place in podium" :key="place.rank" class="pedestal" :class="'place-' + place.rank">
            <PlaceMedal :rank="place.rank" label />
            <div v-for="player in place.players" :key="player.player_id">
              {{ player.player_name }}
            </div>
            <strong>{{ formatScore(place.players[0].current_score) }}</strong>
          </div>
        </div>
        <section>
          <h3>Final standings</h3>
          <div v-for="entry in leaderboard" :key="entry.player_id" class="standing-row">
            <PlaceMedal :rank="entry.final_rank || entry.rank" />
            <div>
              <b>{{ entry.player_name }}</b>
              <small>{{ entry.rounds_played }} {{ entry.rounds_played === 1 ? 'round' : 'rounds' }} · {{ entry.times_bidder }} {{ entry.times_bidder === 1 ? 'bid' : 'bids' }}</small>
            </div>
            <strong>{{ formatScore(entry.current_score) }}</strong>
          </div>
        </section>
        <section v-if="stats.length" class="mt-3">
          <h3>Game stats</h3>
          <div v-for="stat in stats" :key="stat.key" class="standing-row">
            <v-icon size="19">{{ stat.icon }}</v-icon>
            <div><b>{{ stat.label }}</b><small>{{ stat.detail }}</small></div>
            <strong>{{ stat.value }}</strong>
          </div>
        </section>
        <section v-if="achievements.length" class="mt-3">
          <h3>Achievements</h3>
          <div v-for="award in achievements" :key="award.key" class="standing-row">
            <v-icon size="19">{{ award.icon }}</v-icon>
            <div><b>{{ award.title }} · {{ award.playerName }}</b><small>{{ award.detail }}</small></div>
          </div>
        </section>
        <footer>
          <v-btn rounded="lg" color="white" variant="outlined" to="/games?new=1">New Game</v-btn>
          <v-btn rounded="lg" color="#ffdb75" @click="open = false">View Results</v-btn>
        </footer>
      </div>
    </div>
  </v-dialog>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { formatScore } from '@/utils/scoring'
import { playWinnerSound, soundEnabled } from '@/utils/sound'
import { playSummary, stopAnnouncer, summaryState } from '@/utils/announcer'
import { gameSummary } from '@/utils/game-summary'
import CheerDancer from './CheerDancer.vue'
import PlaceMedal from './PlaceMedal.vue'

const open = defineModel({ type: Boolean })
const props = defineProps({
  game: { type: Object, required: true },
  leaderboard: { type: Array, required: true },
  rounds: { type: Array, default: () => [] },
  stats: { type: Array, default: () => [] },
  achievements: { type: Array, default: () => [] },
})
const atRank = rank => props.leaderboard.filter(p => Number(p.final_rank || p.rank) === rank)
const champions = computed(() => atRank(1))
const podium = computed(() => [2, 1, 3].map(rank => ({ rank, players: atRank(rank) })).filter(p => p.players.length))
const celebrating = ref(false)

const summary = computed(() => (props.game.status === 'completed'
  ? gameSummary(props.game, props.leaderboard, props.rounds) : null))
const summaryFailed = ref(false)
const summaryNote = computed(() => {
  if (!soundEnabled.value) return 'Turn sound on to hear the summary'
  if (summaryFailed.value) return 'Your browser blocked the sound. Tap play again, and check that this site is allowed to play audio.'
  return `“${summary.value.script.title}”`
})
async function toggleSummary() {
  if (summaryState.value === 'playing') return stopAnnouncer()
  celebrating.value = false
  summaryFailed.value = !(await playSummary(summary.value.clips))
}
onBeforeUnmount(() => { if (summaryState.value !== 'idle') stopAnnouncer() })
watch(open, visible => {
  celebrating.value = false
  summaryFailed.value = false
  if (!visible && summaryState.value !== 'idle') stopAnnouncer()
})
watch(celebrating, visible => { if (visible) playWinnerSound() })

const confetti = Array.from({ length: 54 }, (_, i) => ({
  left: (i * 17 + 7) % 100 + '%',
  animationDelay: (i * .13) % 1.7 + 's',
  animationDuration: 2 + (i * .19) % 1.3 + 's',
  background: ['#ffe09a', '#fffaf0', '#bc6a57', '#84c7ac'][i % 4],
}))
</script>

<style scoped>
.winner-overlay {
  position: relative;
  overflow-y: auto;
  height: 100%;
  padding: 20px 14px max(28px, env(safe-area-inset-bottom));
  background: #103e35;
  color: #fff;
}
.winner-content { position: relative; margin: 0 auto; max-width: 580px; text-align: center; overflow-wrap: anywhere; }
header { position: relative; padding: 4px 42px; }
header .v-btn { position: absolute; right: 0; top: 0; }
header p, small { display: block; color: #c0d7ce; }
h1 { font-size: 1.05rem; }
.stage { margin: 18px 0; }
.stage.celebrating {
  display: grid;
  grid-template-columns: 30% minmax(0, 1fr) 30%;
  align-items: center;
}
.stage h2 { font: bold clamp(2rem, 7vw, 3rem)/1.1 var(--st-font-display); margin-block: 5px; }
.celebrating h2 { font-size: clamp(1.1rem, 4vw, 1.6rem); }
.stage strong { font-size: 1.6rem; }
.stage strong, .cup { color: #ffde91; }
.cup { margin-bottom: 6px; }
footer, .podium { display: flex; justify-content: center; flex-wrap: wrap; gap: 10px; }
.podium { flex-wrap: nowrap; align-items: stretch; margin-block: 24px 18px; gap: 6px; }
.pedestal {
  flex: 1; min-width: 0; padding: 10px 4px;
  background: #ffffff09;
  border-top: 3px solid; border-radius: 12px 12px 0 0; font-size: clamp(.8rem, 3.5vw, 1rem);
}
.pedestal div { margin-block: 6px; color: white; line-height: 1.25; font-weight: bold; }
.place-1 { color: #ffe083; padding-bottom: 40px; }
.place-2 { color: #dfeaff; margin-top: 16px; padding-bottom: 24px; }
.place-3 { color: #ffb588; margin-top: 30px; }
section { background: #ffffff0c; border: 1px solid #ffffff30; border-radius: 12px; padding: 14px; text-align: left; }
h3 { font-size: .8rem; color: #c0d7ce; letter-spacing: .1em; text-transform: uppercase; margin-bottom: 8px; }
.standing-row { display: grid; align-items: center; grid-template-columns: 32px 1fr auto; padding: 7px 0; border-top: 1px solid #ffffff15; }
footer { margin-top: 18px; }
.confetti { position: fixed; inset: 0; pointer-events: none; overflow: hidden; }
.confetti i { position: absolute; top: -12px; width: 6px; height: 10px; }
@media (prefers-reduced-motion: no-preference) {
  .confetti i { animation: fall linear both; }
}
@keyframes fall { to { transform: translateY(110vh) rotate(620deg); opacity: 0; } }

</style>
