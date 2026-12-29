import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { REVEAL_CLIPS, revealClips, silentTimes } from '../frontend/src/utils/reveal.js'

const player = (player_id, player_name, final_rank) => ({ player_id, player_name, final_rank })
const said = (board, round) => revealClips(board, round, () => 0)
const hasFile = (id) => existsSync(new URL(`../frontend/src/assets/voice/${id}.mp3`, import.meta.url))

test('third, second and the winner are revealed in that order', () => {
  const clips = said([player(1, 'Mani', 1), player(2, 'Sunil', 2), player(3, 'Doss', 3), player(4, 'Malar', 4)])
  assert.deepEqual(clips.filter((c) => c.rank).map((c) => c.rank), [3, 2, 1])
  assert.deepEqual(clips.filter((c) => c.player).map((c) => c.player), [3, 2, 1])
})

test('ties name everyone and leave out places nobody has', () => {
  const clips = said([player(1, 'Mani', 1), player(2, 'Sunil', 1), player(3, 'Doss', 3)])
  assert.deepEqual(clips.filter((c) => c.rank).map((c) => c.rank), [3, 1])
  assert.deepEqual(clips.slice(-3).map((c) => c.id), ['name-mani', 'and', 'name-sunil'])
})

test('the last round is called first, without a next bidder', () => {
  const round = { bid_won: true, participants: [{ player_name: 'Mani', team: 'bidding', role: 'bidder' }] }
  const clips = said([player(1, 'Mani', 1)], round)
  assert.deepEqual(clips.slice(0, 2).map((c) => c.id), ['won-1', 'name-mani'])
  assert.equal(clips[2].rank, 1)
})

test('every reveal clip is recorded, also for an unknown player', () => {
  const clips = said([player(1, 'Stranger', 1), player(2, 'Sunil', 2), player(3, 'Doss', 3)])
  for (const id of [...REVEAL_CLIPS, ...clips.map((c) => c.id)]) assert.ok(id && hasFile(id), `missing ${id}`)
})

test('without sound the steps still follow each other', () => {
  const clips = said([player(1, 'Mani', 1), player(2, 'Sunil', 2)])
  const times = silentTimes(clips)
  assert.equal(times.length, clips.length + 1)
  assert.ok(times.every((t, i) => !i || t > times[i - 1]))
})
