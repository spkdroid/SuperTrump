// The spoken 45-second game summaries. Each script is used only when `when` is
// true for the game. A sentence is skipped if one of its {slots} is unknown, so
// a summary never states something that did not happen.
// After changing any text, run scripts/record-voice.mjs and scripts/voice-docs.mjs.
import { PLAYER_NAMES, nameClipId } from './voice-lines.js'

export const SCRIPTS = [
  {
    id: 'photo-finish', title: 'Photo Finish', rule: 'The winner is ahead by 20 points or fewer',
    when: (f) => f.margin <= 20,
    lines: [
      'Alright, that was a close one. Let\'s take a quick look at how it went.',
      'Total rounds played... {rounds}.',
      'And after all of that, there was hardly anything between the top two. On one side, we had... {winner}.',
      'And right there next to them... {second}.',
      'Number of times the lead changed... {leadChanges}.',
      'So nobody really got to relax. One more bid made, or one more bid lost, and we\'d have a different winner.',
      'But when we added it all up, just barely ahead, it was... {winner}.',
      'Second place, that was a really good game, and you were right there. A couple of points, that\'s all it was. Maybe the next one goes your way. Thanks for playing, everyone.',
    ],
  },
  {
    id: 'landslide', title: 'Big Win', rule: 'The winner is ahead by 150 points or more',
    when: (f) => f.margin >= 150,
    lines: [
      'Okay, so this one wasn\'t very close. One player had a really good day, and the scoreboard shows it.',
      'Your winner, with plenty of room to spare... {winner}.',
      'There was a big gap at the end, and nobody could close it. People tried bigger bids, and they tried different partners, but it just didn\'t happen this time.',
      'Second place went to... {second}.',
      'And third place went to... {third}.',
      'Good effort, but everybody else was pretty much playing for second. Some days the cards just keep coming, and you play them well.',
      'So enjoy this one. Next game, everybody starts from zero again, and I think a few people will be looking for a rematch.',
      'Once more, nicely done... {winner}.',
    ],
  },
  {
    id: 'comeback', title: 'The Comeback', rule: 'The winner was fourth or lower at the halfway point',
    when: (f) => f.rounds > 10 && f.halfRank >= 4,
    lines: [
      'So this game looked very different at the halfway point. Let\'s go back for a second.',
      'Halfway through, the player in front was... {halfLeader}.',
      'Our winner wasn\'t even in the top three at that point. To be fair, nobody was really paying attention to them.',
      'But then things started to turn. A good hand here, a decent bid there, and the points slowly added up.',
      'They took the lead for good in round... {lastLeadRound}.',
      'And they held on to it from there. So your winner, coming from behind, is... {winner}.',
      'Second place went to... {second}.',
      'It\'s a good reminder for all of us. If you\'re having a slow first half, don\'t worry about it too much. There\'s usually still time. Good game, everyone.',
    ],
  },
  {
    id: 'front-runner', title: 'Start to Finish', rule: 'The winner took the lead for good in the first half',
    when: (f) => f.rounds > 10 && f.lastLeadRound && f.lastLeadRound <= f.totalRounds / 2,
    lines: [
      'This one was pretty steady. Somebody got in front early, and they stayed there.',
      'They took the lead for good back in round... {lastLeadRound}.',
      'And from that point on, everybody was chasing... {winner}.',
      'There were some good tries. A few big bids, a few careful ones. But the lead never went away.',
      'The closest one in the end was... {second}.',
      'And in third place... {third}.',
      'Playing from the front isn\'t as easy as it looks. Everybody\'s watching you, and one bad stretch can undo a lot of good work. That didn\'t happen today.',
      'It was just solid, patient card playing, pretty much from start to finish. So, well played... {winner}.',
    ],
  },
  {
    id: 'seesaw', title: 'Back and Forth', rule: 'The lead changed hands 7 times or more',
    when: (f) => f.leadChanges >= 7,
    lines: [
      'This game went back and forth quite a bit. If you lost track of who was winning, you\'re not the only one.',
      'Number of times the lead changed... {leadChanges}.',
      'That\'s a lot. Every time somebody settled in at the top, somebody else came along.',
      'At the halfway point, the leader was... {halfLeader}.',
      'But there was still a lot of game left, and things kept moving around.',
      'The last change at the top came in round... {lastLeadRound}.',
      'And that one stuck. So when it was all done, the winner was... {winner}.',
      'And not too far behind, in second... {second}.',
      'That was a fun one to follow. Take a break, get some water, and maybe we do it again. Good game, everyone.',
    ],
  },
  {
    id: 'late-steal', title: 'Late Winner', rule: 'The winner rarely led, then took the lead for good in the last fifth of the game',
    when: (f) => f.rounds > 10 && f.lastLeadRound > f.totalRounds * 0.8 && f.winnerLedShare < 0.4,
    lines: [
      'So, this one was decided pretty late. For most of the game, our winner was just staying close and waiting for a chance.',
      'Total rounds played... {rounds}.',
      'And the lead changed for the last time in round... {lastLeadRound}.',
      'That\'s cutting it close. But it only matters who\'s in front at the end, and that was... {winner}.',
      'That\'s a tough one for second place. You played a good game... {second}.',
      'And in third... {third}.',
      'I\'m sure we\'ll be hearing about this one for a while. And that\'s fair enough. If I won like that, I\'d probably bring it up too.',
      'So the lesson is simple. Stay close, be patient, and see what happens. Thanks for playing, everyone.',
    ],
  },
  {
    id: 'bid-masters', title: 'Good Bidding', rule: 'At least 65 percent of bids were made',
    when: (f) => f.rounds > 10 && f.madeRate >= 0.65,
    lines: [
      'There was some really good bidding in this game. When somebody made a call today, they usually got there.',
      'Total rounds played... {rounds}.',
      'And the number of bids made... {made}.',
      'That\'s a good number. It means people were reading their cards well, and the partners were helping out.',
      'The player who bid the most today was... {topBidder}.',
      'And with everything added up, your winner is... {winner}.',
      'Second place went to... {second}.',
      'If you were on the defending side, it was probably a long day. It happens. The cards will come around, and you\'ll get your chance to break a few bids. Overall, that was a well played game. Nice job, everyone.',
    ],
  },
  {
    id: 'broken-bids', title: 'Good Defense', rule: 'At least 42 percent of bids were broken',
    when: (f) => f.rounds > 10 && f.madeRate <= 0.58,
    lines: [
      'It was a tough day for the bidders. The defense did a good job, and a lot of bids didn\'t make it.',
      'Number of bids that were broken... {broken}.',
      'So if one of yours was in there, don\'t feel too bad. You had company.',
      'You could kind of see it happening. The bid sounds fine, the first few tricks look okay, and then it slowly slips away.',
      'But somebody still came out ahead, and that was... {winner}.',
      'In second place... {second}.',
      'And in third... {third}.',
      'Points were hard to come by today, so finishing near the top of this one is a good result. Next time you\'re thinking about going one higher, maybe take another look at your cards first. Good game, everyone.',
    ],
  },
  {
    id: 'fifty-six-fever', title: 'Going Big', rule: 'At least half of the rounds were bids of 56',
    when: (f) => f.rounds > 10 && f.fiftySixes >= f.totalRounds / 2,
    lines: [
      'So, this table likes to bid big. Small bids were pretty hard to find today.',
      'Number of times somebody bid fifty-six... {fiftySixes}.',
      'That\'s the highest bid you can make, and people just kept making it.',
      'The one who made the most of them was... {fiftySixKing}.',
      'Some of those worked out nicely. Some of them didn\'t, and that costs a lot of points. That\'s the deal when you bid that high.',
      'When it all settled down, the player on top was... {winner}.',
      'And in second place... {second}.',
      'It makes for an interesting game, that\'s for sure. Maybe next time somebody will try a nice, quiet twenty-eight. Probably not, though. Good game, everyone.',
    ],
  },
  {
    id: 'bold-champion', title: 'The Busy Bidder', rule: 'The winner also bid the most often',
    when: (f) => f.rounds > 10 && f.topBidder === f.winner,
    lines: [
      'You don\'t win if you don\'t bid, and one player really took that to heart today.',
      'With more bids than anyone else at the table... {winner}.',
      'While other people were waiting for a better hand, they just went ahead and played the one they had.',
      'Number of bids they made... {winnerMade}.',
      'It doesn\'t always work, and when it goes wrong, it costs you. But they kept at it, and it paid off in the end.',
      'Second place went to... {second}.',
      'And third place went to... {third}.',
      'So today, the busiest bidder at the table also finished with the most points, and that doesn\'t happen every time. Well played... {winner}.',
    ],
  },
  {
    id: 'quiet-champion', title: 'Under the Radar', rule: 'The winner bid less often than the average player',
    when: (f) => f.rounds > 10 && f.winnerBids < f.totalRounds / f.players,
    lines: [
      'You may not have noticed our winner today, and I think that was part of the plan.',
      'The player doing most of the bidding was... {topBidder}.',
      'So that\'s where everybody was looking. Meanwhile, somebody else was quietly picking up points.',
      'They didn\'t bid very often. They picked their spots, helped their partners, and let the score add up. And at the end, on top, it was... {winner}.',
      'In second place... {second}.',
      'You don\'t have to bid on every hand to win this game. Being a good partner counts for a lot, and today it counted for the most.',
      'So maybe keep an eye on the quiet ones next time. They\'re usually up to something. Good game, everyone.',
    ],
  },
  {
    id: 'marathon', title: 'The Long One', rule: '45 rounds or more',
    when: (f) => f.totalRounds >= 45,
    lines: [
      'That was a long one. Thanks for sticking with it, everybody.',
      'Total rounds played... {rounds}.',
      'Bids made... {made}.',
      'Bids broken... {broken}.',
      'That\'s a lot of cards. I think the tea went cold somewhere in the middle, and the snacks didn\'t last either.',
      'In a short game, a bit of luck can carry you. In a game this long, you have to play well for hours, and nobody did that better than... {winner}.',
      'In second place... {second}.',
      'And in third... {third}.',
      'Good effort from the whole table. Now stand up, stretch your legs, and get some rest. We\'ll pick this up again another day.',
    ],
  },
  {
    id: 'sprint', title: 'Quick One', rule: '10 rounds or fewer',
    when: (f) => f.totalRounds <= 10,
    lines: [
      'Okay, that was a quick one. We were just getting started, and it\'s already over.',
      'In a short game, there isn\'t much time to fix a mistake. One good hand can put you in front, and one bad hand can put you out of it.',
      'So the player who got it right this time was... {winner}.',
      'Nice and quick. No fuss.',
      'In second place... {second}.',
      'And in third... {third}.',
      'I know some of you will say it was too short to count. But it\'s on the board, so it counts. If you want another go, that\'s easy enough. The cards are right there, and everybody\'s already sitting down. Good game, everyone.',
    ],
  },
  {
    id: 'fallen-leader', title: 'So Close', rule: 'The halfway leader did not win',
    when: (f) => f.rounds > 10 && f.halfLeader && f.halfLeader !== f.winner,
    lines: [
      'This was a game of two halves, and they went to two different people.',
      'The first half belonged to... {halfLeader}.',
      'They were in front at the break, and things were looking good. But there were still a lot of cards left to play.',
      'In the second half, the points started going the other way. A few hands didn\'t work out, and the lead slipped away.',
      'The last change at the top came in round... {lastLeadRound}.',
      'And that\'s how it stayed. Your winner is... {winner}.',
      'It\'s never fun to lose a lead like that, but it happens to everyone at some point.',
      'So to our halfway leader, you played a good first half. Do that twice next time, and you\'ll be fine. Thanks for playing, everyone.',
    ],
  },
  {
    id: 'climber', title: 'On the Move', rule: 'Another player rose 3 places or more after halfway',
    when: (f) => f.rounds > 10 && f.climber,
    lines: [
      'We\'ll get to the winner in a moment. First, somebody had a really good second half, and I want to mention it.',
      'Moving up the board after the break... {climber}.',
      'Number of places gained... {climb}.',
      'That\'s a nice recovery. It would have been easy to give up on that one, and they didn\'t.',
      'But the top spot was already taken. Your winner today is... {winner}.',
      'They played well, and nobody managed to move them at the end.',
      'In second place... {second}.',
      'So some people won, some people moved up, and some people brought the snacks. We need all three. Good game, everyone, and I\'ll see you at the next one.',
    ],
  },
  {
    id: 'podium-fight', title: 'Battle for Second', rule: 'Second and third are 25 points apart or fewer',
    when: (f) => f.rounds > 10 && f.second && f.third && f.podiumGap <= 25,
    lines: [
      'We have a winner, but let\'s start with second place, because that one was really close.',
      'There were only a few points in it. Just ahead, in second... {second}.',
      'And just behind, in third... {third}.',
      'One hand goes differently, and those two swap places. I have a feeling that\'s going to come up on the way home.',
      'And a little further up, in first place, your winner is... {winner}.',
      'Bids made around the table today... {made}.',
      'And they all counted for something. A couple of points doesn\'t feel like much when you\'re playing the hand. Then you get to the end, and it\'s the whole difference.',
      'So that\'s how it finished. Nicely played by all three, and good game, everyone.',
    ],
  },
  {
    id: 'highlight-reel', title: 'Quick Recap', rule: 'Any game', any: true,
    when: () => true,
    lines: [
      'Alright, here\'s a quick recap, in case you were in the kitchen for some of it.',
      'Your winner today is... {winner}.',
      'Good cards, good timing, and maybe a little bit of luck. That\'s usually how it goes.',
      'Total rounds played... {rounds}.',
      'Bids made... {made}.',
      'Second place went to... {second}.',
      'And third place went to... {third}.',
      'We had some good bids, and we had some that people would probably like to take back. And I\'m pretty sure somebody asked what trump was, more than once.',
      'Good effort from the whole table. Now stand up, stretch your legs, and get some rest. We\'ll pick this up again another day.',
    ],
  },
  {
    id: 'joint-champions', title: 'It\'s a Tie', rule: 'First place is tied', tie: true,
    when: (f) => f.tied,
    lines: [
      'Alright, that was a close one. Let\'s take a quick look at how it went.',
      'Total rounds played... {rounds}.',
      'And after all of that, there was hardly anything between the top two. On one side, we had... {winner}.',
      'And right there next to them... {coWinner}.',
      'Number of times the lead changed... {leadChanges}.',
      'And they all counted for something. A couple of points doesn\'t feel like much when you\'re playing the hand. Then you get to the end, and it\'s the whole difference.',
      'So at the top, we have... {winner}.',
      'And right there next to them... {coWinner}.',
      'That was a fun one to follow. Take a break, get some water, and maybe we do it again. Good game, everyone.',
    ],
  },
]

// Spoken instead of a name when a player has no recording.
export const ROLE_CLIPS = {
  'role-winner': 'our champion',
  'role-second': 'the runner up',
  'role-third': 'the third place finisher',
  'role-player': 'one fearless player',
}
const ROLES = { winner: 'role-winner', second: 'role-second', third: 'role-third' }

const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
  'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty']
const spell = (n) => (n < 20 ? ONES[n] : [TENS[Math.floor(n / 10)], ONES[n % 10]].filter(Boolean).join('-'))
export const MAX_NUMBER = 60
export const NUMBER_CLIPS = Object.fromEntries(
  Array.from({ length: MAX_NUMBER - 1 }, (_, i) => [`num-${i + 2}`, spell(i + 2)]),
)

// 'After {rounds} rounds.' -> [{ text: 'After' }, { slot: 'rounds' }, { text: 'rounds.' }]
export function splitLine(line) {
  return line.split(/(\{\w+\})/).map((part) => {
    const slot = part.match(/^\{(\w+)\}$/)?.[1]
    return slot ? { slot } : { text: part.replace(/^[\s,.!?:]+/, '').trim() }
  }).filter((part) => part.slot || part.text)
}

// Clip id for every fixed piece of narration. Identical text is recorded once.
export const NARRATION = {}
const idByText = new Map()
for (const script of SCRIPTS) {
  let n = 0
  for (const line of script.lines) {
    for (const { text } of splitLine(line)) {
      if (!text || idByText.has(text)) continue
      const id = `sum-${script.id}-${++n}`
      idByText.set(text, id)
      NARRATION[id] = text
    }
  }
}

export const narrationClip = (text) => idByText.get(text)

const num = (value) => Number(value) || 0

export function gameFacts(game, leaderboard, rounds) {
  const board = [...leaderboard].sort((a, b) => num(b.current_score) - num(a.current_score))
  if (!board.length || !rounds.length) return null
  const ordered = [...rounds].sort((a, b) => a.round_number - b.round_number)
  const name = new Map(board.map((p) => [p.player_id, p.player_name]))
  const score = (i) => num(board[i]?.current_score)
  const alone = (i) => board[i] && score(i) !== score(i - 1) && (!board[i + 1] || score(i) !== score(i + 1))

  const totals = new Map(board.map((p) => [p.player_id, 0]))
  const rankOf = (id) => 1 + [...totals.values()].filter((v) => v > totals.get(id)).length
  const half = Math.floor(ordered.length / 2)
  const halfRanks = new Map()
  let halfLeader = null
  let leader = null
  let leadChanges = 0
  let lastLeadRound = null
  let roundsLed = 0
  ordered.forEach((round, i) => {
    for (const p of round.participants || []) totals.set(p.player_id, num(totals.get(p.player_id)) + num(p.score))
    const best = Math.max(...totals.values())
    const top = [...totals].filter(([, v]) => v === best)
    // A shared lead does not count as a change
    if (top.length === 1 && top[0][0] !== leader) {
      if (leader !== null) leadChanges += 1
      leader = top[0][0]
      lastLeadRound = round.round_number
    }
    if (top.length === 1 && top[0][0] === board[0].player_id) roundsLed += 1
    if (i + 1 === half) {
      for (const id of totals.keys()) halfRanks.set(id, rankOf(id))
      if (top.length === 1) halfLeader = top[0][0]
    }
  })

  const tally = (list) => {
    const counts = new Map()
    for (const r of list) counts.set(r.bidder_id, (counts.get(r.bidder_id) || 0) + 1)
    const [first, next] = [...counts].sort((a, b) => b[1] - a[1])
    return { counts, top: first && first[1] > 1 && first[1] !== next?.[1] ? first[0] : null }
  }
  const made = ordered.filter((r) => r.bid_won)
  const fiftySixes = ordered.filter((r) => num(r.bid_amount) === 56)
  const bids = tally(ordered)
  const tied = board.length > 1 && score(0) === score(1)
  const winnerId = board[0].player_id
  const climbs = board
    .map((p) => [p.player_id, num(halfRanks.get(p.player_id)) - rankOf(p.player_id)])
    .filter(([id]) => id !== winnerId).sort((a, b) => b[1] - a[1])
  const climbed = climbs[0]?.[1] >= 3 && climbs[0][1] !== climbs[1]?.[1]

  return {
    players: board.length, totalRounds: ordered.length, rounds: ordered.length,
    tied, margin: board.length > 1 ? score(0) - score(1) : null,
    winner: name.get(winnerId), coWinner: tied ? board[1].player_name : null,
    second: alone(1) ? board[1].player_name : null,
    third: alone(2) ? board[2].player_name : null,
    podiumGap: score(1) - score(2),
    made: made.length, broken: ordered.length - made.length, madeRate: made.length / ordered.length,
    fiftySixes: fiftySixes.length, fiftySixKing: name.get(tally(fiftySixes.filter((r) => r.bid_won)).top) || null,
    leadChanges, lastLeadRound: leader === winnerId ? lastLeadRound : null,
    winnerLedShare: roundsLed / ordered.length,
    halfLeader: name.get(halfLeader) || null, halfRank: num(halfRanks.get(winnerId)),
    topBidder: name.get(bids.top) || null,
    winnerBids: bids.counts.get(winnerId) || 0, winnerMade: made.filter((r) => r.bidder_id === winnerId).length,
    climber: climbed ? name.get(climbs[0][0]) : null, climb: climbed ? climbs[0][1] : null,
  }
}

export function eligibleScripts(facts) {
  if (!facts) return []
  if (facts.tied) return SCRIPTS.filter((s) => s.tie)
  const fits = SCRIPTS.filter((s) => !s.tie && s.when(facts))
  // Skip scripts that would lose too many sentences, then prefer the ones that
  // tell this game's own story over the ones that suit any game.
  const full = fits.filter((s) => s.lines.length - spokenLines(s, facts) <= 2)
  const special = full.filter((s) => !s.any)
  if (special.length > 1) return special
  return full.length ? full : fits
}

const recordedNames = new Set(PLAYER_NAMES.map(nameClipId))

function slotClip(slot, value) {
  if (value === null || value === undefined) return null
  if (typeof value === 'number') return value >= 2 && value <= MAX_NUMBER ? `num-${value}` : null
  const id = nameClipId(value)
  return recordedNames.has(id) ? id : ROLES[slot] || 'role-player'
}

// Clips for one script: [{ id, pause, endsLine }], where pause is the silence after it.
export function scriptClips(script, facts) {
  return script.lines.flatMap((line) => {
    const parts = splitLine(line).map(({ slot, text }) => (slot ? slotClip(slot, facts[slot]) : idByText.get(text)))
    if (parts.includes(null)) return []
    return parts.map((id, i) => {
      const endsLine = i === parts.length - 1
      return { id, pause: endsLine ? 0.8 : 0.1, endsLine }
    })
  })
}

const spokenLines = (script, facts) => scriptClips(script, facts).filter((clip) => clip.endsLine).length

// The same game always gets the same script.
export function gameSummary(game, leaderboard, rounds) {
  const facts = gameFacts(game, leaderboard, rounds)
  const scripts = eligibleScripts(facts)
  if (!scripts.length) return null
  const script = scripts[num(game.id) % scripts.length]
  return { script, clips: scriptClips(script, facts) }
}
