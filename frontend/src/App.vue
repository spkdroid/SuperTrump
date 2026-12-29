<template>
  <v-app class="st-app-root">
    <!-- ── Navigation Drawer ─────────────────────────── -->
    <v-navigation-drawer
      v-if="!isLoginRoute"
      v-model="drawer"
      :rail="!compact && rail"
      :width="272"
      :permanent="!compact"
      :temporary="compact"
      mobile-breakpoint="md"
      color="surface"
      class="nav-drawer st-drawer-surface"
    >
      <!-- Brand Header -->
      <div class="nav-brand" :class="{ 'nav-brand-rail': !compact && rail }">
        <div class="brand-icon-wrap">
          <img src="/logo/jester-192.jpg" alt="Super Trump logo" class="brand-logo-img" />
        </div>
        <transition name="brand-fade">
          <div v-if="compact || !rail" class="brand-text-wrap">
            <div class="brand-name">Super Trump</div>
            <div class="brand-tagline">Card Tracker</div>
          </div>
        </transition>
        <v-spacer v-if="compact || !rail" />
        <v-btn
          v-if="!compact"
          :icon="rail ? 'mdi-chevron-right' : 'mdi-chevron-left'"
          variant="text"
          density="compact"
          size="small"
          @click="rail = !rail"
        />
      </div>

      <v-divider class="soft-divider" />

      <v-list density="compact" nav class="mt-2">
        <v-list-item
          v-for="item in navItems"
          :key="item.to"
          :prepend-icon="item.icon"
          :title="item.title"
          :to="item.to"
          rounded="lg"
          active-color="primary"
          class="nav-item mb-1"
        />
      </v-list>

      <template #append>
        <v-list-item v-if="compact" :title="store.currentUser?.username" prepend-icon="mdi-account">
          <template #append>
            <v-btn icon="mdi-logout" aria-label="Logout" variant="text" @click="doLogout" />
          </template>
        </v-list-item>
        <v-divider class="soft-divider" />
        <v-list density="compact" nav class="py-2">
          <v-list-item
            prepend-icon="mdi-book-open-variant"
            title="Rules"
            rounded="lg"
            class="nav-item"
            @click="rulesDialog = true"
          />
        </v-list>
      </template>
    </v-navigation-drawer>

    <!-- ── App Bar ────────────────────────────────────── -->
    <v-app-bar v-if="!isLoginRoute" flat color="surface" class="app-bar-border st-topbar">
      <v-app-bar-nav-icon aria-label="Toggle navigation" variant="text"
        @click="compact ? drawer = !drawer : rail = !rail" />
      <div class="app-bar-logo-wrap mr-2">
        <img src="/logo/jester-192.jpg" alt="Super Trump logo" class="app-bar-logo-img" />
      </div>
      <v-app-bar-title class="ms-1">
        <span class="font-weight-bold text-on-surface">Super Trump</span>
        <span v-if="!compact" class="text-caption ml-2 text-medium-emphasis">Scoring System</span>
      </v-app-bar-title>
      <v-spacer v-if="!compact" />
      <v-chip
        v-if="!compact && store.currentUser"
        color="surface-variant"
        size="small"
        label
        class="mr-2"
      >
        <v-icon start size="14">mdi-account</v-icon>
        {{ store.currentUser.username }}
      </v-chip>
      <v-chip v-if="!compact" color="primary" size="small" label variant="tonal" class="mr-3">
        <v-icon start size="14">mdi-cards</v-icon>
        Live Scoring
      </v-chip>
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
      <v-btn v-if="!compact" variant="text" color="primary" prepend-icon="mdi-logout" @click="doLogout">
        Logout
      </v-btn>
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
          <v-btn icon="mdi-close" variant="text" @click="rulesDialog = false" />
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
  </v-app>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useDisplay, useTheme } from 'vuetify'
import { useAppStore } from '@/store'
import { bindTapSounds, soundEnabled, toggleSound } from '@/utils/sound'

const store       = useAppStore()
const route       = useRoute()
const router      = useRouter()
const theme       = useTheme()
const { smAndDown: compact } = useDisplay()
const drawer      = ref(!compact.value)
watch(compact, small => { drawer.value = !small })
watch(() => route.fullPath, () => { if (compact.value) drawer.value = false })
const rail        = ref(false)
const rulesDialog = ref(false)
const themeName   = ref('supertrump-light')

let unbindTapSounds = null

const isLoginRoute = computed(() => route.name === 'Login')
const isDarkMode = computed(() => theme.global.name.value === 'supertrump-dark')

const navItems = [
  { icon: 'mdi-view-dashboard-outline', title: 'Dashboard',   to: '/'            },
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
})

onBeforeUnmount(() => {
  unbindTapSounds?.()
})

watch(themeName, (next) => {
  applyTheme(next)
})
</script>

<style scoped>
.soft-divider { opacity: 0.1; }
.rules-scroll { max-height: 75vh; }
.preline-text { white-space: pre-line; }

.auth-main {
  padding-top: 0 !important;
}

.st-app-root {
  color: var(--st-text);
}

/* ── Nav Drawer brand header ─────────────────────────────── */
.nav-drawer {
  border-right: 1px solid var(--st-border) !important;
}

.st-drawer-surface {
  box-shadow: var(--st-elevated-shadow);
  background: var(--st-drawer-bg) !important;
  backdrop-filter: blur(14px);
}

.nav-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 12px 14px 14px;
  min-height: 62px;
}
.nav-brand-rail {
  flex-direction: column;
  gap: 6px;
  padding: 12px 8px;
  min-height: auto;
  align-items: center;
}
.brand-icon-wrap {
  width: 38px; height: 38px;
  border-radius: 10px;
  background: rgba(var(--st-primary-rgb), 0.14);
  box-shadow: 0 8px 14px rgba(var(--st-primary-rgb), 0.18);
  display: flex; align-items: center; justify-content: center;
  flex-shrink: 0;
  overflow: hidden;
}

.brand-logo-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.app-bar-logo-wrap {
  width: 32px;
  height: 32px;
  border-radius: 10px;
  background: rgba(var(--st-primary-rgb), 0.12);
  overflow: hidden;
  flex-shrink: 0;
}

.app-bar-logo-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.brand-text-wrap { flex-grow: 1; min-width: 0; }
.brand-name {
  font-size: 0.98rem;
  font-weight: 800;
  color: rgb(var(--v-theme-on-surface));
  line-height: 1.2;
  white-space: nowrap;
  font-family: var(--st-font-display);
}
.brand-tagline {
  font-size: 10px;
  color: var(--st-text-muted);
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

:deep(.nav-item) {
  margin-inline: 8px;
  min-height: 42px;
  border-radius: 12px;
}

:deep(.nav-item .v-list-item-title) {
  font-weight: 600;
}

/* Active nav item highlight */
:deep(.nav-item.v-list-item--active) {
  background: rgba(var(--st-primary-rgb), 0.14) !important;
}

/* App bar bottom accent */
.app-bar-border {
  border-bottom: 1px solid var(--st-border) !important;
  box-shadow: 0 1px 0 rgba(0, 0, 0, 0.03);
}

.st-topbar {
  background: var(--st-topbar-bg) !important;
  backdrop-filter: blur(14px);
}

:deep(.st-topbar .v-toolbar__content) {
  gap: 10px;
  min-height: 68px !important;
  padding-inline: 14px;
}

:deep(.st-topbar .v-btn),
:deep(.st-topbar .v-chip) {
  margin-inline-start: 2px;
}

@media (max-width: 960px) {
  :deep(.st-topbar .v-toolbar__content) {
    gap: 8px;
    min-height: 64px !important;
    padding-inline: 10px;
  }
}

/* Brand transition */
.brand-fade-enter-active, .brand-fade-leave-active { transition: opacity 0.15s; }
.brand-fade-enter-from, .brand-fade-leave-to { opacity: 0; }
@media (max-width: 399px) {
  :deep(.st-topbar .v-toolbar__content) { gap: 0; padding-inline: 0; }
  :deep(.st-topbar .v-btn) { margin-inline-start: 0; }
}
@media (max-width: 359px) {
  .app-bar-logo-wrap { width: 26px; height: 26px; margin-right: 0 !important; }
  .st-topbar .v-toolbar-title { font-size: 1rem; }
}
</style>
