<template>
  <v-dialog v-model="open" fullscreen transition="fade-transition" aria-label="Game results">
    <div class="winner-overlay" :class="{ revealing: reveal }">
      <div v-if="cheering" class="confetti" aria-hidden="true">
        <i v-for="(style, i) in confetti" :key="i" :style="style" />
      </div>
      <div class="winner-content">
        <header>
          <v-btn icon="mdi-close" aria-label="Close results" variant="text" @click="open = false" />
          <h1>{{ game.name }}</h1>
          <p>Final results</p>
        </header>
        <div v-if="reveal && !winnerShown" class="stage call" aria-live="polite">
          <v-icon aria-hidden="true" size="42" class="cup waiting">mdi-trophy-outline</v-icon>
          <div :key="calling" class="rise">
            <small>{{ call.label }}</small>
            <p v-if="call.detail">{{ call.detail }}</p>
            <h2 v-for="player in call.players" :key="player.player_id" class="pop">{{ player.player_name }}</h2>
          </div>
        </div>
        <div v-else class="stage" :class="{ celebrating: cheering, won: winnerShown }" :aria-live="reveal ? 'polite' : undefined">
          <CheerDancer v-if="cheering" />
          <div class="winner-text">
            <v-icon aria-hidden="true" size="42" class="cup">mdi-trophy-outline</v-icon>
            <small>{{ champions.length > 1 ? 'Joint winners' : 'Winner' }}</small>
            <h2 v-for="player in shownChampions" :key="player.player_id">{{ player.player_name }}</h2>
            <strong v-if="champions.length">{{ formatScore(champions[0].current_score) }}</strong>
          </div>
          <CheerDancer v-if="cheering" mirror />
        </div>
        <v-btn v-if="!reveal" size="small" variant="outlined" rounded="lg" :aria-pressed="celebrating"
          @click="toggleCelebration">
          {{ celebrating ? 'Hide celebration' : 'Play celebration' }}
        </v-btn>
        <div v-if="summary && !reveal" class="mt-3">
          <v-btn rounded="lg" color="#ffdb75" :loading="summaryState === 'loading'" :disabled="!soundEnabled"
            :prepend-icon="summaryState === 'playing' ? 'mdi-stop' : 'mdi-play-circle'" @click="toggleSummary">
            {{ summaryState === 'playing' ? 'Stop summary' : 'Play game summary' }}
          </v-btn>
          <small class="mt-1" aria-live="polite">{{ summaryNote }}</small>
        </div>
        <div class="podium">
          <div v-for="place in podium" :key="place.rank" class="pedestal"
            :class="['place-' + place.rank, { waiting: !placeShown(place), landed: reveal && placeShown(place) }]">
            <PlaceMedal :rank="place.rank" label />
            <div v-for="player in place.players" :key="player.player_id" class="podium-name"
              :class="{ unseen: !isShown(player) }" :aria-hidden="!isShown(player)">
              {{ player.player_name }}
            </div>
            <strong :class="{ unseen: !placeShown(place) }" :aria-hidden="!placeShown(place)">{{ formatScore(place.players[0].current_score) }}</strong>
          </div>
        </div>
        <v-btn v-if="reveal" class="skip" rounded="lg" size="large" color="#ffdb75" append-icon="mdi-chevron-right"
          @click="finishReveal(false)">
          Skip to results
        </v-btn>
        <div v-else :class="{ entering }">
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
    </div>
  </v-dialog>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { formatScore } from '@/utils/scoring'
import { playWinnerSound, soundEnabled } from '@/utils/sound'
import { playReveal, playSummary, stopAnnouncer, summaryState } from '@/utils/announcer'
import { revealClips, silentTimes } from '@/utils/reveal'
import { gameSummary } from '@/utils/game-summary'
import cheerImage from '@/assets/sideline.webp'
import CheerDancer from './CheerDancer.vue'
import PlaceMedal from './PlaceMedal.vue'

const open = defineModel({ type: Boolean })
// Set before opening to announce the places one by one: 'last-round' (calls the
// round first), 'voice' or 'silent'. Cleared when the full results are showing.
const reveal = defineModel('reveal', { type: String, default: '' })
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
function toggleCelebration() {
  celebrating.value = !celebrating.value
  if (celebrating.value) playWinnerSound()
}

const LABELS = { 1: 'And the winner is', 2: 'Second place', 3: 'Third place' }
const calling = ref(0)        // the place being announced, 0 before the first one
const shown = ref(new Set())  // ids of the players already revealed
const entering = ref(false)
let revealTimers = []
let revealRun = 0

const isShown = player => !reveal.value || shown.value.has(player.player_id)
const placeShown = place => place.players.some(isShown)
const shownChampions = computed(() => champions.value.filter(isShown))
const winnerShown = computed(() => Boolean(reveal.value) && shownChampions.value.length > 0)
const cheering = computed(() => celebrating.value || winnerShown.value)
const call = computed(() => {
  if (calling.value) return { label: LABELS[calling.value], players: atRank(calling.value).filter(isShown) }
  const round = reveal.value === 'last-round' && props.rounds.at(-1)
  return {
    label: round ? 'Last round' : 'Final scores are in',
    detail: round && `${round.bidder_name} ${round.bid_won ? 'made' : 'lost'} the bid of ${round.bid_amount}`,
    players: [],
  }
})

async function startReveal() {
  const run = ++revealRun
  new Image().src = cheerImage // ready before the winner is named
  calling.value = 0
  shown.value = new Set()
  entering.value = false
  const clips = revealClips(props.leaderboard, reveal.value === 'last-round' ? props.rounds.at(-1) : null)
  const spoken = reveal.value === 'silent' ? null : await playReveal(clips)
  if (run !== revealRun) return
  const times = spoken || silentTimes(clips)
  const later = (seconds, action) => revealTimers.push(setTimeout(action, seconds * 1000))
  clips.forEach((clip, i) => {
    if (clip.rank) later(times[i], () => { calling.value = clip.rank })
    if (clip.player) later(times[i], () => { shown.value = new Set([...shown.value, clip.player]) })
  })
  if (reveal.value !== 'silent') later(times.at(-1) - 0.7, playWinnerSound)
  later(times.at(-1) + 1.6, () => finishReveal(true))
}

function finishReveal(animate) {
  revealRun += 1
  revealTimers.forEach(clearTimeout)
  revealTimers = []
  stopAnnouncer()
  entering.value = animate
  celebrating.value = winnerShown.value // keep cheering once the winner is out
  reveal.value = ''
}

onBeforeUnmount(() => {
  if (reveal.value) finishReveal(false)
  else if (summaryState.value !== 'idle') stopAnnouncer()
})
watch(open, visible => {
  celebrating.value = false
  summaryFailed.value = false
  entering.value = false
  if (visible && reveal.value) startReveal()
  else if (reveal.value) finishReveal(false)
  else if (!visible && summaryState.value !== 'idle') stopAnnouncer()
})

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
  grid-template-columns: 1fr auto 1fr;
  justify-items: center;
}
/* A cheerleader on each side of the cup, with the names and score below */
.celebrating .dancer { grid-row: 1 / 3; width: clamp(80px, 26vw, 130px); }
.celebrating .dancer:first-child { grid-column: 1; }
.celebrating .dancer:last-child { grid-column: 3; }
.celebrating .winner-text { display: contents; }
.celebrating .winner-text > * { grid-column: 1 / -1; }
.celebrating .cup { grid-area: 1 / 2; align-self: end; }
.celebrating small { grid-area: 2 / 2; }
.stage h2 { font: bold clamp(2rem, 7vw, 3rem)/1.1 var(--st-font-display); margin-block: 5px; }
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
.revealing .winner-content { display: flex; flex-direction: column; min-height: 100%; max-width: 680px; }
.revealing .stage { flex: 1; display: grid; place-content: center; justify-items: center; min-height: 190px; margin: 8px 0; }
.revealing .stage h2 { font-size: clamp(2.2rem, 9vw, 4rem); }
.revealing .stage small { font-size: 1rem; }
.revealing .podium { align-items: flex-end; }
.revealing .pedestal { margin-top: 0; padding-block: 14px; font-size: clamp(.85rem, 3.8vw, 1.15rem); }
.revealing .place-1 { min-height: min(34vh, 270px); }
.revealing .place-2 { min-height: min(27vh, 210px); }
.revealing .place-3 { min-height: min(21vh, 160px); }
.revealing .place-1.landed { background: linear-gradient(#ffdb7555, #ffdb7510); }
.call p { font-size: 1.05rem; margin-top: 4px; }
.pedestal { transition: opacity .4s, transform .5s cubic-bezier(.2, 1.4, .4, 1), background .4s; }
.pedestal.waiting { opacity: .4; }
.pedestal.waiting .place-medal { visibility: hidden; }
.pedestal.landed { background: #ffffff1c; }
.unseen { visibility: hidden; }
.revealing .stage:has(h2:nth-of-type(3)) h2 { font-size: clamp(1.4rem, 6vw, 2.2rem); }
@media (max-height: 480px) and (orientation: landscape) {
  .revealing .winner-content { display: grid; grid-template: auto 1fr auto / 1fr 1fr; column-gap: 16px; max-width: 900px; }
  .revealing header { grid-column: 1 / -1; }
  .revealing .stage { grid-row: 2 / 4; min-height: 0; }
  .revealing .podium { align-self: end; margin-block: 8px; }
  .revealing .dancer { width: 80px; }
  .revealing .place-1 { min-height: 48vh; }
  .revealing .place-2 { min-height: 40vh; }
  .revealing .place-3 { min-height: 34vh; }
  .skip { justify-self: center; }
}
.skip { align-self: center; position: sticky; bottom: max(12px, env(safe-area-inset-bottom)); margin-top: 8px; }
.confetti { position: fixed; inset: 0; pointer-events: none; overflow: hidden; }
.confetti i { position: absolute; top: -12px; width: 6px; height: 10px; }
@media (prefers-reduced-motion: no-preference) {
  .confetti i { animation: fall linear both; }
  .revealing .winner-content { animation: rise .5s both; }
  .pedestal.waiting { transform: scaleY(.45); transform-origin: bottom; }
  .pedestal { transform-origin: bottom; }
  .rise { animation: rise .35s both; }
  .pop, .won h2, .landed .podium-name:not(.unseen) { animation: pop .55s cubic-bezier(.2, 1.5, .4, 1) both; }
  .landed .place-medal { animation: pop .5s both; }
  .cup.waiting { animation: pulse 1.2s ease-in-out infinite; }
  .won .cup { animation: pop .8s cubic-bezier(.2, 1.6, .4, 1) both, pulse 1.2s .8s ease-in-out infinite; }
  .entering > *, .entering .standing-row { animation: rise .45s both; }
  .entering .standing-row:nth-child(n + 3) { animation-delay: .08s; }
  .entering .standing-row:nth-child(n + 4) { animation-delay: .16s; }
  .entering .standing-row:nth-child(n + 5) { animation-delay: .24s; }
  .entering .standing-row:nth-child(n + 6) { animation-delay: .32s; }
  .entering .standing-row:nth-child(n + 7) { animation-delay: .4s; }
}
@keyframes fall { to { transform: translateY(110vh) rotate(620deg); opacity: 0; } }
@keyframes rise { from { transform: translateY(18px); opacity: 0; } }
@keyframes pop { from { transform: scale(.4); opacity: 0; } }
@keyframes pulse { 50% { transform: scale(1.12); } }
</style>
