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
  'lost-1':    "Ooh, not today! The bid's busted! The defense takes it!",
  'lost-2':    "Denied! Get that out of here! What a stop by the defense!",
  'lost-3':    "Oh no, they came up short! Tough break for the bidding team!",
  'and':       'and',
  'outro-1':   "Let's go!",
  'outro-2':   "Nice job, guys!",
  'outro-3':   "How about that!",
  'team-won':  "Yes! They got it! The bidding team takes the round!",
  'next-1':    "Okay, next round! First to bid...",
  'next-2':    "Here we go again! Kicking off the bidding...",
  'next-3':    "All right, new round! Bidding first...",
  'dealer':    "And dealing this one...",
  'start-1':   "Cards out, let's play!",
  'start-2':   "Deal them up, here we go!",
  'start-3':   "Game on, everybody!",
}

export function nameClipId(name) {
  return `name-${String(name || '').trim().toLowerCase().replace(/\s+/g, '-')}`
}

const recorded = new Set(PLAYER_NAMES.map(nameClipId))

// Returns the clip ids to play, in order, for a saved round. `nextDeal` is the
// next round's deal order: the first player bids first and the last one deals.
// Leave it out when no round follows.
export function roundClips(round, nextDeal = [], random = Math.random) {
  const pick = (prefix) => `${prefix}-${1 + Math.floor(random() * 3)}`
  return [...resultClips(round, pick), ...nextRoundClips(nextDeal, pick)]
}

function resultClips(round, pick) {
  // A lost bid only gets a short call, without reading out the other team
  if (!round.bid_won) return [pick('lost')]

  const names = (round.participants || [])
    .filter((p) => p.team === 'bidding')
    .map((p) => nameClipId(p.player_name))
  // Never announce a partial list: a player without a recording gets the team line.
  if (!names.length || names.some((id) => !recorded.has(id))) return ['team-won']

  const list = names.length > 1 ? [...names.slice(0, -1), 'and', names.at(-1)] : names
  return [pick('won'), ...list, pick('outro')]
}

function nextRoundClips(deal, pick) {
  if (deal.length < 2) return []
  const bidder = nameClipId(deal[0].name)
  const dealer = nameClipId(deal.at(-1).name)
  if (!recorded.has(bidder) || !recorded.has(dealer)) return []
  return [pick('next'), bidder, 'dealer', dealer, pick('start')]
}
