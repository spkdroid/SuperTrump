<template>
  <details v-if="order" class="order">
    <summary>
      <v-icon color="primary" size="22">mdi-rotate-right</v-icon>
      <span>
        <strong>Round {{ roundNumber }} · Deal &amp; play order</strong>
        <span class="summary-line">{{ order.dealer.name }} deals · {{ order.deal[0].name }} bids first</span>
      </span>
      <v-icon class="chevron" size="20">mdi-chevron-down</v-icon>
    </summary>
    <div class="sequence">
      <p>Deal clockwise, starting after the dealer. Repeat until everyone has six cards. Bid in the same order.</p>
      <ol aria-label="Deal and bidding order">
        <li v-for="(player, index) in order.deal" :key="player.id">
          <span>{{ index + 1 }}</span>{{ player.name }}
        </li>
      </ol>
      <strong>First trick</strong>
      <p v-if="order.honors">{{ order.play[0].name }} leads with Honors and may open with trump.</p>
      <p v-else>{{ order.deal[0].name }} leads unless the opening bid is 40 or more. Then the bidder leads.</p>
      <ol v-if="order.honors" aria-label="First trick order">
        <li v-for="(player, index) in order.play" :key="player.id">
          <span>{{ index + 1 }}</span>{{ player.name }}
        </li>
      </ol>
      <p>Continue clockwise. Each trick winner leads the next trick. {{ order.deal[0].name }} deals next round.</p>
    </div>
  </details>
</template>

<script setup>
import { computed } from 'vue'
import { roundOrder } from '@/utils/order'

const props = defineProps({
  players: { type: Array, required: true },
  roundNumber: { type: Number, required: true },
  bidAmount: Number,
  bidderId: Number,
})
const order = computed(() => roundOrder(props.players, props.roundNumber, props.bidAmount, props.bidderId))
</script>

<style scoped>
.order {
  border: 1px solid var(--st-border-strong);
  border-radius: 16px;
  background: var(--st-surface);
  font-size: .9rem;
  overflow-wrap: anywhere;
}
summary {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  cursor: pointer;
  list-style: none;
}
summary::-webkit-details-marker { display: none; }
.summary-line { display: block; color: var(--st-text-muted); }
.chevron { margin-left: auto; }
[open] .chevron { transform: rotate(180deg); }
.sequence { border-top: 1px solid var(--st-border); padding: 14px 16px; }
ol { display: flex; flex-wrap: wrap; gap: 6px; margin: 10px 0 14px; list-style: none; }
li { display: flex; align-items: center; gap: 7px; background: var(--st-soft-fill); padding: 5px 10px 5px 5px; border-radius: 16px; }
li span {
  display: grid;
  place-items: center;
  min-width: 22px;
  height: 22px;
  border-radius: 50%;
  background: rgb(var(--v-theme-primary));
  color: rgb(var(--v-theme-on-primary));
  font-size: .75rem;
  font-weight: 700;
}
</style>
