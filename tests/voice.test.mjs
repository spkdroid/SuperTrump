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

test('a made bid announces the bidding team', () => {
  assert.deepEqual(roundClips(won, [], first),
    ['won-1', 'name-madhu-r', 'name-sunil', 'and', 'name-doss', 'outro-1'])
})

test('a lost bid never reads out player names', () => {
  assert.deepEqual(roundClips(lost, [], first), ['lost-1'])
  assert.deepEqual(roundClips(lost, [], () => 0.999), ['lost-3'])
})

test('the next round names the first bidder and the dealer', () => {
  assert.deepEqual(roundClips(lost, deal, first),
    ['lost-1', 'next-1', 'name-sunil', 'dealer', 'name-kumar', 'start-1'])
  assert.deepEqual(roundClips(won, deal, first).slice(-5),
    ['next-1', 'name-sunil', 'dealer', 'name-kumar', 'start-1'])
})

test('the voice agrees with the deal order shown in the app', () => {
  const players = ['Mani', 'Kumar', 'Sunil', 'Doss'].map((name, i) => ({ id: i + 1, name, seat_number: i + 1 }))
  const order = roundOrder(players, 2)
  const clips = roundClips(lost, order.deal, first)
  assert.equal(clips[2], nameClipId(order.deal[0].name))
  assert.equal(clips[4], nameClipId(order.dealer.name))
})

test('a single winner has no "and"', () => {
  assert.deepEqual(roundClips({ bid_won: true, participants: [player('Malar', 'bidding')] }, [], first),
    ['won-1', 'name-malar', 'outro-1'])
})

test('players without a recording are never announced as a partial list', () => {
  assert.deepEqual(roundClips({ bid_won: true, participants: [...participants, player('New', 'bidding')] }), ['team-won'])
  assert.deepEqual(roundClips(lost, [{ name: 'New' }, { name: 'Kumar' }], first), ['lost-1'])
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
