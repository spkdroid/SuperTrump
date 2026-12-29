import test from 'node:test'
import assert from 'node:assert/strict'
import scoring from '../backend/src/scoring.js'
import * as preview from '../frontend/src/utils/scoring.js'
import { roundOrder } from '../frontend/src/utils/order.js'

for (const engine of [scoring, preview]) {
  const name = engine === scoring ? 'Saved scores' : 'Round preview'
  test(name + ' award each partner 56 for a winning opening 56', () => {
    for (const partners of [0, 1, 2, 3]) {
      const scores = engine.calculateScores(56, engine.getBidType(56), true, partners)
      assert.equal(scores.bidderScore, 112)
      assert.equal(scores.partnerScoreEach, partners ? 56 : 0)
      assert.equal(scores.partnerTotalScore, partners * 56)
    }
  })

  test(name + ' preserve losses, upgrades, ordinary bids and last-round doubling', () => {
    for (const [bid, type, won, last, bidder, each] of [
      [56, 'initial_56', false, false, -224, -28],
      [56, 'initial_56', true, true, 224, 112],
      [56, 'upgraded_56', true, false, 84, 28],
      [56, 'upgraded_56', false, false, -168, -28],
      [40, 'honors', false, false, -80, -20],
      [35, 'normal', true, false, 35, 17],
    ]) {
      const scores = engine.calculateScores(bid, type, won, 2, last)
      assert.equal(scores.bidderScore, bidder)
      assert.equal(scores.partnerScoreEach, each)
      assert.equal(scores.partnerTotalScore, 2 * each)
    }
  })
}

test('API resolves 56 consistently and describes the actual partner amount', () => {
  assert.equal(scoring.resolveBidType(56, 'midgame_changed'), 'initial_56')
  assert.equal(scoring.resolveBidType(56, 'upgraded_56'), 'upgraded_56')
  assert.equal(scoring.describeScoringFormula(56, 'initial_56', true).partnersCalc, '+56 each')
  assert.equal(scoring.describeScoringFormula(56, 'initial_56', false).partnersCalc, '−28 each')
})

const seats = [3, 1, 4, 2].map(seat_number => ({ seat_number, id: seat_number * 10 }))
const ids = order => order.map(p => p.id)
test('the dealer rotates in saved seat order, starting with seat one', () => {
  assert.equal(roundOrder([], 1), null)
  assert.equal(roundOrder(seats, 1).dealer.id, 10)
  assert.deepEqual(ids(roundOrder(seats, 1).deal), [20, 30, 40, 10])
  assert.deepEqual(ids(roundOrder(seats, 2).deal), [30, 40, 10, 20])
  assert.deepEqual(ids(roundOrder(seats, 4).deal), [10, 20, 30, 40])
  assert.equal(roundOrder(seats, 5).dealer.id, 10)
  assert.deepEqual(ids(seats), [30, 10, 40, 20])
})
test('Honors change the opening lead and leave dealing order intact', () => {
  assert.deepEqual(ids(roundOrder(seats, 1, 39, 40).play), [20, 30, 40, 10])
  const honors = roundOrder(seats, 1, 40, 40)
  assert.deepEqual(ids(honors.play), [40, 10, 20, 30])
  assert.deepEqual(ids(honors.deal), [20, 30, 40, 10])
})
