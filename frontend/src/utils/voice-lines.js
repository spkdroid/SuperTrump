// Every line the round announcer can say. Each entry is one recorded clip:
// frontend/src/assets/voice/<id>.mp3. After changing this file, run
// scripts/record-voice.mjs and update docs/VOICE_LINES.md.

export const PLAYER_NAMES = [
  'Madhu R', 'Vijayalingam', 'Sunil', 'Mani', 'Sivakumar', 'Sezhian',
  'Nataraj', 'Singaravelan', 'Kumar', 'Ponnusamy', 'Gururaj', 'Malar',
  'Nagarajan', 'Doss', 'Iyenar', 'Elango', 'Madhu M', 'Govindarajan',
]

export const PHRASES = {
  'won-1':     'Bid made. Round goes to...',
  'won-2':     "That's a win for...",
  'won-3':     'Nice bid from...',
  'lost-1':    'Bid lost. Tough one for...',
  'lost-2':    "That's a loss for...",
  'lost-3':    'Not this time for...',
  'and':       'and',
  'team-won':  'Bid made. The bidding team wins the round.',
  'team-lost': 'Bid lost. The bidding team loses the round.',
  'next':      'Next round. Bidding first...',
  'dealer':    'And the dealer is...',
  'start':     "Let's play.",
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
  return [...resultClips(round, pick), ...nextRoundClips(nextDeal)]
}

// Names the bidder and partners, win or lose. The other team is never named.
function resultClips(round, pick) {
  const result = round.bid_won ? 'won' : 'lost'
  const names = (round.participants || [])
    .filter((p) => p.team === 'bidding')
    .sort((a, b) => (b.role === 'bidder') - (a.role === 'bidder'))
    .map((p) => nameClipId(p.player_name))
  // Never announce a partial list: a player without a recording gets the team line.
  if (!names.length || names.some((id) => !recorded.has(id))) return [`team-${result}`]
  return [pick(result), ...(names.length > 1 ? [...names.slice(0, -1), 'and', names.at(-1)] : names)]
}

function nextRoundClips(deal) {
  if (deal.length < 2) return []
  const bidder = nameClipId(deal[0].name)
  const dealer = nameClipId(deal.at(-1).name)
  if (!recorded.has(bidder) || !recorded.has(dealer)) return []
  return ['next', bidder, 'dealer', dealer, 'start']
}
