<template>
  <v-app class="st-app-root">
    <v-app-bar v-if="!isLoginRoute" flat color="surface" class="masthead" :height="compact ? 60 : 72">
      <div class="st-page-shell masthead-inner">
        <v-menu v-if="compact" location="bottom start">
          <template #activator="{ props }">
            <v-app-bar-nav-icon v-bind="props" aria-label="Toggle navigation" />
          </template>
          <v-list min-width="230" aria-label="Navigation">
            <v-list-item v-for="item in navItems" :key="item.to" :to="item.to"
              :prepend-icon="item.icon" :title="item.title" color="primary" />
            <v-list-item prepend-icon="mdi-book-open-variant" title="Rules" @click="rulesDialog = true" />
            <v-divider />
            <v-list-item prepend-icon="mdi-logout" title="Logout" :subtitle="store.currentUser?.username" @click="doLogout" />
          </v-list>
        </v-menu>
        <router-link to="/" class="brand-name">
          <img src="/logo/jester-192.jpg" alt="" width="40" height="40" />
          Super Trump
        </router-link>
        <nav v-if="!compact" aria-label="Main">
          <router-link v-for="item in navItems" :key="item.to" :to="item.to"
            :class="{ current: item.to === '/games' && route.path.startsWith('/games/') }">
            {{ item.title }}
          </router-link>
          <button type="button" @click="rulesDialog = true">Rules</button>
        </nav>
        <v-spacer />
        <v-tooltip :text="isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'">
          <template #activator="{ props }">
            <v-btn
              v-bind="props"
              aria-label="Toggle theme"
              :icon="isDarkMode ? 'mdi-weather-sunny' : 'mdi-weather-night'"
              variant="text"
              color="primary"
              class="mr-1"
              @click="toggleTheme"
            />
          </template>
        </v-tooltip>
        <v-tooltip :text="soundEnabled ? 'Sound on' : 'Sound muted'">
          <template #activator="{ props }">
            <v-btn
              v-bind="props"
              aria-label="Toggle sound"
              :icon="soundEnabled ? 'mdi-volume-high' : 'mdi-volume-off'"
              variant="text"
              color="primary"
              class="mr-1"
              @click="toggleSound"
            />
          </template>
        </v-tooltip>
        <v-menu v-if="!compact" location="bottom end">
          <template #activator="{ props }">
            <v-btn v-bind="props" variant="text" append-icon="mdi-chevron-down" class="account">
              {{ store.currentUser?.username }}
            </v-btn>
          </template>
          <v-list><v-list-item title="Logout" prepend-icon="mdi-logout" @click="doLogout" /></v-list>
        </v-menu>
      </div>
    </v-app-bar>

    <!-- ── Main Content ───────────────────────────────── -->
    <v-main :class="{ 'auth-main': isLoginRoute }">
      <router-view v-slot="{ Component }">
        <v-fade-transition mode="out-in">
          <component :is="Component" />
        </v-fade-transition>
      </router-view>
    </v-main>

    <!-- ── Toast Notifications ───────────────────────── -->
    <v-snackbar
      v-for="n in store.notifications"
      :key="n.id"
      :color="n.type"
      location="bottom right"
      :timeout="4000"
      model-value
    >
      <v-icon start>{{ n.type === 'error' ? 'mdi-alert-circle' : 'mdi-check-circle' }}</v-icon>
      {{ n.message }}
    </v-snackbar>

    <!-- ── Rules Dialog ───────────────────────────────── -->
    <v-dialog v-model="rulesDialog" max-width="720" scrollable>
      <v-card color="surface">
        <v-card-title class="d-flex align-center pa-4">
          <v-icon color="secondary" class="mr-2">mdi-cards-playing</v-icon>
          Super Trump rules
          <v-spacer />
          <v-btn icon="mdi-close" aria-label="Close rules" variant="text" @click="rulesDialog = false" />
        </v-card-title>
        <v-divider />
        <v-card-text class="pa-4 rules-scroll">
          <div v-for="section in rulesSections" :key="section.title" class="mb-4">
            <div class="text-primary font-weight-bold text-subtitle-1 mb-2">{{ section.title }}</div>
            <div class="text-body-2 text-medium-emphasis preline-text">{{ section.text }}</div>
          </div>
        </v-card-text>
      </v-card>
    </v-dialog>
    <v-snackbar :model-value="updateReady" :timeout="-1" location="top" color="primary">
      A new version is ready. Reload to keep sound working.
      <template #actions>
        <v-btn variant="text" @click="reloadApp">Reload</v-btn>
      </template>
    </v-snackbar>
  </v-app>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useDisplay, useTheme } from 'vuetify'
import { useAppStore } from '@/store'
import { bindTapSounds, soundEnabled, toggleSound } from '@/utils/sound'
import { updateReady, watchForUpdates } from '@/utils/update'

const store       = useAppStore()
const route       = useRoute()
const router      = useRouter()
const theme       = useTheme()
const { smAndDown: compact } = useDisplay()
const rulesDialog = ref(false)
const themeName   = ref('supertrump-light')

let unbindTapSounds = null

const isLoginRoute = computed(() => route.name === 'Login')
const isDarkMode = computed(() => theme.global.name.value === 'supertrump-dark')

const navItems = [
  { icon: 'mdi-view-dashboard-outline', title: 'Scorebook',   to: '/'            },
  { icon: 'mdi-account-group',          title: 'Players',     to: '/players'     },
  { icon: 'mdi-cards-outline',          title: 'Games',       to: '/games'       },
  { icon: 'mdi-trophy-outline',         title: 'Leaderboard', to: '/leaderboard' },
]

const rulesSections = [
  {
    title: 'Card Points',
    text:  'Joker — 0 pts (Super Trump, most powerful)\nJack — 3 pts | 9 — 2 pts | A — 1 pt | 10 — 1 pt\nKing, Queen, 8, 7, 6 — 0 pts\nTotal: 56 points per game (2 decks × 4 suits × 7 pts)',
  },
  {
    title: 'Bidding',
    text:  'Minimum bid: 28 | Maximum: 56\nHighest bidder sets trump or declares No Trump.\nBidder asks for 1–2 partner cards (secretly).\nBid ≥ 40 = Honors, lead with trump allowed.',
  },
  {
    title: 'Deal and play order',
    text: 'Choose players clockwise. Seat 1 deals first, then the dealer moves one seat clockwise each round. Start dealing and bidding with the next seat. Deal six cards each.\nThe first player after the dealer leads unless the opening bid is at least 40. In that case the bidder leads. Continue clockwise. Each trick winner leads the next trick.',
  },
  {
    title: 'Scoring',
    text: 'The bidding team wins by collecting at least the bid. Opponents score zero.\n28–39 · Bidder wins or loses the bid.\n40–55 · Bidder wins the bid or loses twice the bid.\nOpening 56 · Bidder +112, each partner +56 on a win. Bidder −224, each partner −28 on a loss.\nUpgraded 56 · Bidder +84 or −168.\nExcept for a winning opening 56, each partner wins or loses half the bid rounded down. Last Round doubles every score.',
  },
  {
    title: 'Medals',
    text: 'The three highest places earn gold, silver and bronze. Tied players share a place. For example, two gold medalists are followed by bronze.',
  },
]

let stopUpdateChecks = null
function reloadApp() { window.location.reload() }

function doLogout() {
  store.logout()
  router.push('/login')
}

function applyTheme(name) {
  const next = name === 'supertrump-dark' ? 'supertrump-dark' : 'supertrump-light'
  theme.global.name.value = next
  document.documentElement.dataset.theme = next === 'supertrump-dark' ? 'dark' : 'light'
  localStorage.setItem('st-theme', next)
}

function toggleTheme() {
  themeName.value = isDarkMode.value ? 'supertrump-light' : 'supertrump-dark'
}

onMounted(() => {
  const savedTheme = localStorage.getItem('st-theme')
  const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)')?.matches
  themeName.value = savedTheme || (prefersDark ? 'supertrump-dark' : 'supertrump-light')
  applyTheme(themeName.value)
  unbindTapSounds = bindTapSounds()
  stopUpdateChecks = watchForUpdates()
})

onBeforeUnmount(() => {
  unbindTapSounds?.()
  stopUpdateChecks?.()
})

watch(themeName, (next) => {
  applyTheme(next)
})
</script>

<style scoped>
.rules-scroll { max-height: 75vh; }
.preline-text { white-space: pre-line; }

.auth-main {
  padding-top: 0 !important;
}

.st-app-root {
  color: var(--st-text);
}

.masthead { border-bottom: 1px solid var(--st-border); }
.masthead-inner {
  display: flex;
  align-items: center;
  height: 100%;
  width: min(var(--st-page-width), 100% - 48px);
}
.brand-name {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  gap: 10px;
  font: bold 1.5rem var(--st-font-display);
  letter-spacing: -.045em;
  color: var(--st-text);
  text-decoration: none;
}
.brand-name img { border-radius: 50%; }
nav {
  display: flex;
  height: 100%;
  gap: clamp(20px, 2.4vw, 40px);
  margin-left: clamp(30px, 5vw, 72px);
}
nav a, nav button {
  display: grid;
  align-items: center;
  color: var(--st-text-muted);
  text-decoration: none;
  font-size: .92rem;
  font-weight: 600;
  border-block: 3px solid transparent;
}
nav :is(.router-link-active, .current, :hover) {
  color: rgb(var(--v-theme-primary));
  border-bottom-color: currentColor;
}
.account { max-width: 132px; }
.account :deep(.v-btn__content) { overflow: hidden; display: block; text-overflow: ellipsis; }
@media (max-width: 959px) {
  .masthead-inner { width: calc(100% - 16px); }
  .brand-name { font-size: 1.25rem; gap: 6px; }
  .brand-name img { width: 32px; height: 32px; }
  .masthead-inner .v-btn { width: 44px; margin-inline: 0 !important; }
}
@media (max-width: 359px) {
  .brand-name img { display: none; }
}
</style>
