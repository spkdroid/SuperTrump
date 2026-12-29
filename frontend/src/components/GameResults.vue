<template>
  <v-dialog v-model="open" fullscreen transition="fade-transition" aria-label="Game results">
    <div class="winner-overlay">
      <div class="confetti" aria-hidden="true">
        <i v-for="(style, i) in confetti" :key="i" :style="style" />
      </div>
      <div class="winner-content">
        <header>
          <v-btn icon="mdi-close" aria-label="Close results" variant="text" @click="open = false" />
          <p>{{ game.name }}</p>
          <h1>Congratulations!</h1>
        </header>
        <div class="stage">
          <div class="sideline" aria-hidden="true">
            <svg viewBox="0 0 64 36" fill="none">
              <path d="M2 18Q32 -15 62 18Q32 51 2 18Z" fill="#bd5729" stroke="#ffe1a1" stroke-width="2" />
              <path d="M4 19Q32 29 60 19Q32 47 4 19Z" fill="#85341b" />
              <path d="M13 9Q18 18 13 27M51 9Q46 18 51 27" stroke="white" stroke-width="4" />
              <path d="M21 16H43M25 12V20M32 12V20M39 12V20" stroke="white" stroke-width="2.5" stroke-linecap="round" />
            </svg>
          </div>
          <CheerDancer />
          <div>
            <div class="cup" aria-hidden="true">🏆</div>
            <small>{{ champions.length > 1 ? 'Champions' : 'Champion' }}</small>
            <h2 v-for="player in champions" :key="player.player_id">{{ player.player_name }}</h2>
            <strong v-if="champions.length">{{ formatScore(champions[0].current_score) }}</strong>
          </div>
          <CheerDancer mirror />
        </div>
        <div v-if="champions.length === 1 && awards.length" class="awards">
          <span v-for="award in awards" :key="award.key">
            <v-icon size="16">{{ award.icon }}</v-icon> {{ award.title }}
          </span>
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
import { computed, watch } from 'vue'
import { formatScore } from '@/utils/scoring'
import { playWinnerSound } from '@/utils/sound'
import CheerDancer from './CheerDancer.vue'
import PlaceMedal from './PlaceMedal.vue'

const open = defineModel({ type: Boolean })
const props = defineProps({
  game: { type: Object, required: true },
  leaderboard: { type: Array, required: true },
  awards: { type: Array, default: () => [] },
  stats: { type: Array, default: () => [] },
  achievements: { type: Array, default: () => [] },
})
const atRank = rank => props.leaderboard.filter(p => Number(p.final_rank || p.rank) === rank)
const champions = computed(() => atRank(1))
const podium = computed(() => [2, 1, 3].map(rank => ({ rank, players: atRank(rank) })).filter(p => p.players.length))
watch(open, visible => { if (visible) playWinnerSound() })

const confetti = Array.from({ length: 54 }, (_, i) => ({
  left: (i * 17 + 7) % 100 + '%',
  animationDelay: (i * .13) % 1.7 + 's',
  animationDuration: 2 + (i * .19) % 1.3 + 's',
  background: ['#ffe79b', '#7acaff', '#ff6a96', '#56edcc'][i % 4],
}))
</script>

<style scoped>
.winner-overlay {
  position: relative;
  overflow-y: auto;
  height: 100%;
  padding: 20px 14px max(28px, env(safe-area-inset-bottom));
  background: radial-gradient(ellipse at 50% 20%, #23498e, #101e45 56%, #08122d);
  color: #fff;
}
.winner-content { position: relative; margin: 0 auto; max-width: 500px; text-align: center; overflow-wrap: anywhere; }
header { position: relative; padding: 4px 42px; }
header .v-btn { position: absolute; right: 0; top: 0; }
header p, small { display: block; color: #c3d8ff; }
h1 { font: 700 clamp(1.15rem, 5.4vw, 2.4rem)/1.25 var(--st-font-display); color: #ffe29c; }
.stage {
  position: relative;
  isolation: isolate;
  display: grid;
  grid-template-columns: 31% minmax(0, 1fr) 31%;
  align-items: center;
  margin-block: 20px 16px;
  padding-bottom: 22px;
}
.stage .dancer { align-self: end; }
.sideline {
  position: absolute;
  z-index: -1;
  inset: auto 0 0;
  height: 23%;
  display: grid;
  place-items: end center;
  background: linear-gradient(180deg, transparent, #08635899 50%, #0a5349);
  border-radius: 0 0 12px 12px;
}
.sideline::before {
  content: '';
  position: absolute;
  inset: auto 0 8px;
  height: 6px;
  background: repeating-linear-gradient(90deg, #c3fff67a 0 2px, transparent 2px 5%);
  border-bottom: 2px solid #c3fff67a;
}
.sideline svg { position: relative; width: 40px; transform: rotate(-18deg); }
.stage h2 { margin-inline: 14%; font-size: clamp(1rem, 4vw, 1.6rem); line-height: 1.2; }
.stage strong { font-size: 2rem; color: #ffe29c; }
.cup { font-size: clamp(3rem, 13vw, 5rem); line-height: 1.3; filter: drop-shadow(0 0 22px #ffcf6455); }
.awards, footer, .podium { display: flex; justify-content: center; flex-wrap: wrap; gap: 10px; }
.awards { font-size: .8rem; color: #c9e1ff; }
.podium { flex-wrap: nowrap; align-items: stretch; margin-block: 24px 18px; gap: 6px; }
.pedestal {
  flex: 1; min-width: 0; padding: 10px 4px;
  background: linear-gradient(180deg, color-mix(in srgb, currentColor 20%, transparent), #ffffff08);
  border-top: 3px solid; border-radius: 12px 12px 0 0; font-size: clamp(.8rem, 3.5vw, 1rem);
}
.pedestal div { margin-block: 6px; color: white; line-height: 1.25; font-weight: bold; }
.place-1 { color: #ffe083; padding-bottom: 40px; }
.place-2 { color: #dfeaff; margin-top: 16px; padding-bottom: 24px; }
.place-3 { color: #ffb588; margin-top: 30px; }
section { background: #ffffff0c; border: 1px solid #ffffff30; border-radius: 18px; padding: 14px; text-align: left; }
h3 { font-size: .8rem; color: #c3d8ff; letter-spacing: .1em; text-transform: uppercase; margin-bottom: 8px; }
.standing-row { display: grid; align-items: center; grid-template-columns: 32px 1fr auto; padding: 7px 0; border-top: 1px solid #ffffff15; }
footer { margin-top: 18px; }
.confetti { position: fixed; inset: 0; pointer-events: none; overflow: hidden; }
.confetti i { position: absolute; top: -12px; width: 6px; height: 10px; }
@media (prefers-reduced-motion: no-preference) {
  .confetti i { animation: fall linear both; }
  .pedestal { animation: rise .55s ease-out both; }
}
@keyframes fall { to { transform: translateY(110vh) rotate(620deg); opacity: 0; } }
@keyframes rise { from { opacity: 0; transform: translateY(20px); } }
</style>
