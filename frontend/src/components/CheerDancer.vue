<template>
  <div class="dancer" :class="{ mirror }" aria-hidden="true">
    <img src="@/assets/sideline.webp" alt="" :class="{ ready }" @load="ready = true" />
  </div>
</template>

<script setup>
import { ref } from 'vue'

defineProps({ mirror: Boolean })
const ready = ref(false)
</script>

<style scoped>
.dancer {
  width: 100%;
  aspect-ratio: 384 / 540;
  overflow: hidden;
  background: radial-gradient(ellipse 40% 2.5% at 50% 97%, #04163899, transparent);
}
.mirror { transform: scaleX(-1); }
img {
  display: block;
  width: 400%;
  max-width: none;
  transform-origin: 12.5% center;
  transform: translate(-75%, -50%);
}
@media (prefers-reduced-motion: no-preference) {
  .ready { animation: cheer 2.4s step-end 2; }
}
/* Four columns by two rows. Switch poses on the beat, then hold the high V. */
@keyframes cheer {
  0% { transform: translate(0, 0); }
  6.25%, 43.75%, 68.75% { transform: translate(-25%, 0); }
  12.5%, 37.5%, 75%, 87.5% { transform: translate(-25%, -50%); }
  18.75%, 31.25% { transform: translate(-50%, 0); }
  25% { transform: translate(-75%, 0); }
  50%, 62.5% { transform: scaleX(-1) translate(0, -50%); }
  56.25% { transform: scaleX(-1) translate(-50%, -50%); }
  81.25%, 93.75%, 100% { transform: translate(-75%, -50%); }
}
</style>
