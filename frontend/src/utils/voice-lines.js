// Every line the round announcer can say. Each entry is one recorded clip:
// frontend/src/assets/voice/<id>.mp3. After changing this file, run
// scripts/record-voice.mjs and update docs/VOICE_LINES.md.

export const PLAYER_NAMES = [
  'Madhu R', 'Vijayalingam', 'Sunil', 'Mani', 'Sivakumar', 'Sezhian',
  'Nataraj', 'Singaravelan', 'Kumar', 'Ponnusamy', 'Gururaj', 'Malar',
  'Nagarajan', 'Doss', 'Iyenar', 'Elango', 'Madhu M', 'Govindarajan',
]

export const PHRASES = {
  'won-1':     'The bid is made! This round goes to',
  'won-2':     'They called it, and they delivered! This round goes to',
  'won-3':     'What a hand! This round belongs to',
  'lost-1':    'The bid is broken! This round goes to',
  'lost-2':    'Denied! The defense holds strong, and the round goes to',
  'lost-3':    'No luck for the bidder! This round belongs to',
  'and':       'and',
  'outro-1':   'Congratulations!',
  'outro-2':   'Well played!',
  'outro-3':   'What a round!',
  'team-won':  'The bid is made! The bidding team wins the round!',
  'team-lost': 'The bid is broken! The defending team wins the round!',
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
