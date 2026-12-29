<template>
  <span v-if="medal" class="place-medal" :title="medal + ' medal'">
    <span role="img" :aria-label="medal + ' medal'">{{ ['🥇', '🥈', '🥉'][rank - 1] }}</span>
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
.place-medal { display: inline-flex; gap: 4px; align-items: center; font-weight: 800; }
[role="img"] { font-size: 1.25em; line-height: 1.3; }
</style>
