import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { PHRASES, PLAYER_NAMES, nameClipId, roundClips } from '../frontend/src/utils/voice-lines.js'
import { NARRATION, NUMBER_CLIPS, ROLE_CLIPS } from '../frontend/src/utils/game-summary.js'
import { summaryDoc } from '../scripts/voice-docs.mjs'

const player = (player_name, team) => ({ player_name, team })
const participants = [
  player('Madhu R', 'bidding'), player('Sunil', 'bidding'), player('Doss', 'bidding'),
  player('Mani', 'opposing'), player('Kumar', 'opposing'),
]
const first = () => 0
const last = () => 0.999

test('a made bid announces the bidding team', () => {
  assert.deepEqual(roundClips({ bid_won: true, participants }, first),
    ['won-1', 'name-madhu-r', 'name-sunil', 'and', 'name-doss', 'outro-1'])
})

test('a broken bid announces the opposing team', () => {
  assert.deepEqual(roundClips({ bid_won: false, participants }, last),
    ['lost-3', 'name-mani', 'and', 'name-kumar', 'outro-3'])
})

test('a single winner has no "and"', () => {
  assert.deepEqual(roundClips({ bid_won: true, participants: [player('Malar', 'bidding')] }, first),
    ['won-1', 'name-malar', 'outro-1'])
})

test('a player without a recording falls back to the team line', () => {
  assert.deepEqual(roundClips({ bid_won: true, participants: [...participants, player('New', 'bidding')] }), ['team-won'])
  assert.deepEqual(roundClips({ bid_won: false }), ['team-lost'])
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
