<template>
  <span v-if="medal" class="place-medal" :title="medal + ' medal'">
    <svg viewBox="0 0 32 38" role="img" :aria-label="medal + ' medal'" :class="'metal-' + rank">
      <path d="M6 1h8l10 17H16Z" fill="#b63f37" />
      <path d="M18 1h8L16 18H8Z" fill="#44746d" />
      <circle cx="16" cy="23" r="13" fill="var(--face)" stroke="var(--rim)" stroke-width="1.5" />
      <circle cx="16" cy="23" r="10" fill="none" stroke="var(--rim)" />
      <text x="16" y="28" text-anchor="middle" font-weight="bold" font-size="14" fill="#332617">{{ rank }}</text>
    </svg>
    <span v-if="label">{{ medal }}</span>
  </span>
  <span v-else class="text-caption font-weight-bold">#{{ rank }}</span>
</template>

<script setup>
import { computed } from 'vue'
const props = defineProps({ rank: { type: [Number, String], required: true }, label: Boolean })
const medal = computed(() => ['Gold', 'Silver', 'Bronze'][props.rank - 1])
</script>

<style scoped>
.place-medal { display: inline-flex; gap: 5px; align-items: center; font-weight: 650; }
svg { width: 1.6em; flex: none; }
.metal-1 { --face: #ffda72; --rim: #a47520; }
.metal-2 { --face: #e0e6ea; --rim: #83939c; }
.metal-3 { --face: #eab289; --rim: #985833; }
</style>
