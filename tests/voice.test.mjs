import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { PHRASES, PLAYER_NAMES, nameClipId, roundClips } from '../frontend/src/utils/voice-lines.js'
import { roundOrder } from '../frontend/src/utils/order.js'
import { NARRATION, NUMBER_CLIPS, ROLE_CLIPS } from '../frontend/src/utils/game-summary.js'
import { summaryDoc } from '../scripts/voice-docs.mjs'

const player = (player_name, team) => ({ player_name, team })
const participants = [
  player('Madhu R', 'bidding'), player('Sunil', 'bidding'), player('Doss', 'bidding'),
  player('Mani', 'opposing'), player('Kumar', 'opposing'),
]
const first = () => 0
const deal = [{ name: 'Sunil' }, { name: 'Doss' }, { name: 'Kumar' }]
const won = { bid_won: true, participants }
const lost = { bid_won: false, participants }

const team = ['name-madhu-r', 'name-sunil', 'and', 'name-doss']

test('the bidder and partners are named, win or lose', () => {
  assert.deepEqual(roundClips(won, [], first), ['won-1', ...team])
  assert.deepEqual(roundClips(lost, [], first), ['lost-1', ...team])
})

test('the other team is never named', () => {
  for (const round of [won, lost]) {
    const clips = roundClips(round)
    assert.ok(!clips.includes('name-mani') && !clips.includes('name-kumar'))
  }
})

test('the bidder is named before the partners', () => {
  const round = { bid_won: false, participants: [player('Sunil', 'bidding'), { ...player('Doss', 'bidding'), role: 'bidder' }] }
  assert.deepEqual(roundClips(round, [], first), ['lost-1', 'name-doss', 'and', 'name-sunil'])
})

test('the next round names the first bidder and the dealer', () => {
  const next = ['next', 'name-sunil', 'dealer', 'name-kumar', 'start']
  assert.deepEqual(roundClips(lost, deal, first), ['lost-1', ...team, ...next])
  assert.deepEqual(roundClips(won, deal, first), ['won-1', ...team, ...next])
})

test('the voice agrees with the deal order shown in the app', () => {
  const players = ['Mani', 'Kumar', 'Sunil', 'Doss'].map((name, i) => ({ id: i + 1, name, seat_number: i + 1 }))
  const order = roundOrder(players, 2)
  const clips = roundClips(lost, order.deal, first)
  assert.equal(clips[clips.indexOf('next') + 1], nameClipId(order.deal[0].name))
  assert.equal(clips[clips.indexOf('dealer') + 1], nameClipId(order.dealer.name))
})

test('a single bidder has no "and"', () => {
  assert.deepEqual(roundClips({ bid_won: true, participants: [player('Malar', 'bidding')] }, [], first), ['won-1', 'name-malar'])
})

test('players without a recording are never announced as a partial list', () => {
  const unknown = [...participants, player('New', 'bidding')]
  assert.deepEqual(roundClips({ bid_won: true, participants: unknown }), ['team-won'])
  assert.deepEqual(roundClips({ bid_won: false, participants: unknown }), ['team-lost'])
  assert.deepEqual(roundClips(lost, [{ name: 'New' }, { name: 'Kumar' }], first), ['lost-1', ...team])
})

test('every line has exactly one recording', () => {
  const ids = [...Object.keys(PHRASES), ...PLAYER_NAMES.map(nameClipId),
    ...Object.keys(NARRATION), ...Object.keys(NUMBER_CLIPS), ...Object.keys(ROLE_CLIPS)].sort()
  const files = readdirSync(new URL('../frontend/src/assets/voice', import.meta.url))
    .filter((file) => file.endsWith('.mp3')).map((file) => file.slice(0, -4)).sort()
  assert.deepEqual(files, ids)
})

test('every announcer line is documented', () => {
  const doc = readFileSync(new URL('../docs/VOICE_LINES.md', import.meta.url), 'utf8')
  for (const id of [...Object.keys(PHRASES), ...PLAYER_NAMES.map(nameClipId)]) assert.ok(doc.includes(`\`${id}.mp3\``), `${id} is missing from docs/VOICE_LINES.md`)
  for (const text of [...Object.values(PHRASES), ...PLAYER_NAMES]) assert.ok(doc.includes(text), `"${text}" is missing from docs/VOICE_LINES.md`)
})

test('docs/GAME_SUMMARIES.md matches the scripts', () => {
  assert.equal(readFileSync(new URL('../docs/GAME_SUMMARIES.md', import.meta.url), 'utf8'), summaryDoc())
})
