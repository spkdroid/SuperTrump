<template>
  <svg viewBox="0 0 132 166" aria-hidden="true" class="dancer" :class="{ mirror }">
    <ellipse cx="66" cy="156" rx="36" ry="4" fill="#091539" opacity=".6" />
    <g class="jump">
      <g v-for="side in [1, -1]" :key="side" :transform="side === 1 ? '' : 'translate(132 0) scale(-1 1)'">
        <g class="leg" :class="{ opposite: side < 0 }">
          <path d="M58 95 L52 121 44 149" fill="none" stroke="var(--skin)" stroke-width="10" stroke-linecap="round" />
          <path d="M49 133 44 149" stroke="#edf6ff" stroke-width="11"/>
          <path d="M49 135 46 143" stroke="var(--team)" stroke-width="11"/>
          <path d="M40 144 Q25 145 26 154 H49 L50 147Z" fill="white"/>
          <path d="M26 153 H49" stroke="#76caff" stroke-width="3"/>
        </g>
      </g>
      <g class="sway">
        <path class="hair" fill="var(--hair)" d="M56 35 Q36 4 31 32 T21 59 Q38 66 43 43 T57 43Z" />
        <path d="M46 30 36 20 34 34 47 33 48 45 55 34Z" fill="var(--team)" />
        <path d="M66 50V67" stroke="var(--skin)" stroke-width="11" />
        <circle cx="66" cy="42" r="22" fill="var(--hair)" />
        <circle cx="66" cy="45" r="18" fill="var(--skin)" />
        <path d="M46 43 Q48 14 74 24 Q89 28 85 44 Q69 40 64 32 Q60 41 46 43" fill="var(--hair)"/>
        <path d="M55 46 Q58 41 61 46 M71 46 Q74 41 77 46" stroke="#251b32" stroke-width="2.2" fill="none" stroke-linecap="round"/>
        <path d="M60 50 Q66 60 72 50Z" fill="#fff" />
        <g v-for="side in [1, -1]" :key="side" :transform="side === 1 ? '' : 'translate(132 0) scale(-1 1)'">
          <g class="arm" :class="{ opposite: side < 0 }">
            <path d="M55 68 36 56 23 37" fill="none" stroke="var(--skin)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M55 68 45 62" stroke="var(--team)" stroke-width="13" />
            <g class="pom">
              <path v-for="i in 12" :key="i" :transform="`rotate(${i * 30} 23 37)`"
                d="M23 37 17 18 23 21 28 15Z" :fill="['#ffe688', 'var(--team)', '#fff'][i % 3]" />
              <circle cx="23" cy="37" r="9" fill="#ffbb29"/>
              <path d="M14 38 21 34 23 27 26 34 32 36 26 39 23 45 21 39Z" fill="white"/>
            </g>
          </g>
        </g>
        <path d="M51 64 59 61 66 67 73 61 81 64 78 86 91 107 Q66 113 41 107 L54 86Z" fill="var(--team)"/>
        <path d="M52 69 66 78 80 69 M53 86 H79 M44 102 Q66 108 88 102" fill="none" stroke="white" stroke-width="4" />
        <path d="M56 90 51 106 M76 90 81 106 M66 90V107" stroke="#242452" stroke-opacity=".24" stroke-width="3" />
      </g>
    </g>
  </svg>
</template>

<script setup>
defineProps({ mirror: Boolean })
</script>

<style scoped>
.dancer { --team: #328cff; --skin: #ffbd83; --hair: #402341; overflow: visible; }
.mirror { --team: #f64b82; --skin: #bd7449; --hair: #231b34; transform: scaleX(-1); }
@media (prefers-reduced-motion: no-preference) {
  .jump { animation: hop .55s ease-in-out 8; }
  .sway { transform-origin: 66px 92px; animation: sway 1.1s ease-in-out 4; }
  .hair { transform-origin: 50px 34px; animation: sway .55s ease-in-out 8; }
  .leg { transform-origin: 58px 96px; animation: kick 1.1s ease-in-out 4; }
  .arm { transform-origin: 55px 68px; animation: wave 1.1s ease-in-out 4; }
  .opposite { animation-direction: reverse; }
  .pom { transform-origin: 23px 37px; animation: shake .22s ease-in-out 20; }
}
@keyframes hop { 50% { transform: translateY(-12px); } }
@keyframes sway { 25% { transform: rotate(9deg); } 75% { transform: rotate(-9deg); } }
@keyframes kick { 25% { transform: rotate(32deg); } 50% { transform: rotate(0); } }
@keyframes wave { 25% { transform: rotate(20deg); } 75% { transform: rotate(-65deg); } }
@keyframes shake { 50% { transform: rotate(24deg) scale(1.12); } }
</style>
