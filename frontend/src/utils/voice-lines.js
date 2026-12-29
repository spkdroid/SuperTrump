// Every line the round announcer can say. Each entry is one recorded clip:
// frontend/src/assets/voice/<id>.mp3. After changing this file, run
// scripts/record-voice.mjs and update docs/VOICE_LINES.md.

export const PLAYER_NAMES = [
  'Madhu R', 'Vijayalingam', 'Sunil', 'Mani', 'Sivakumar', 'Sezhian',
  'Nataraj', 'Singaravelan', 'Kumar', 'Ponnusamy', 'Gururaj', 'Malar',
  'Nagarajan', 'Doss', 'Iyenar', 'Elango', 'Madhu M', 'Govindarajan',
]

export const PHRASES = {
  'won-1':     "Yes! They got it! That round goes to...",
  'won-2':     "Called it, and nailed it! Nice work from...",
  'won-3':     "Oh, what a hand! Give it up for...",
  'lost-1':    "Ooh, not today! The bid's busted! That round goes to...",
  'lost-2':    "Denied! Get that out of here! Big stop from...",
  'lost-3':    "Oh no, they came up short! And who shut it down?",
  'and':       'and',
  'outro-1':   "Let's go!",
  'outro-2':   "Nice job, guys!",
  'outro-3':   "How about that!",
  'team-won':  "Yes! They got it! The bidding team takes the round!",
  'team-lost': "Ooh, not today! The bid's busted! The defense takes the round!",
}

export function nameClipId(name) {
  return `name-${String(name || '').trim().toLowerCase().replace(/\s+/g, '-')}`
}

const recorded = new Set(PLAYER_NAMES.map(nameClipId))

// Returns the clip ids to play, in order, for a saved round.
export function roundClips(round, random = Math.random) {
  const pick = (prefix) => `${prefix}-${1 + Math.floor(random() * 3)}`
  const result = round.bid_won ? 'won' : 'lost'
  const team = round.bid_won ? 'bidding' : 'opposing'
  const names = (round.participants || [])
    .filter((p) => p.team === team)
    .map((p) => nameClipId(p.player_name))

  // Never announce a partial list: a player without a recording gets the team line.
  if (!names.length || names.some((id) => !recorded.has(id))) return [`team-${result}`]

  const list = names.length > 1 ? [...names.slice(0, -1), 'and', names.at(-1)] : names
  return [pick(result), ...list, pick('outro')]
}
