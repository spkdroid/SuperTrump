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
      'Hold your breath, everyone, because this one went right down to the wire!',
      'After {rounds} rounds of bidding, bluffing, and second guessing, almost nothing separated the top two players.',
      'On one side of the scoreboard stood {winner}.',
      'Right behind, refusing to blink, was {second}.',
      'The lead changed hands {leadChanges} times, and nobody could relax for a single card.',
      'One more point here, one broken bid there, and we could be telling a very different story.',
      'But the final score is in, and by the thinnest of margins, your champion is {winner}!',
      'And hold your head high, {second}.',
      'Games like this are exactly why we shuffle the deck again. What a finish!',
    ],
  },
  {
    id: 'landslide', title: 'Landslide', rule: 'The winner is ahead by 150 points or more',
    when: (f) => f.margin >= 150,
    lines: [
      'Ladies and gentlemen, that was not a card game. That was a statement!',
      'When the dust settled after {rounds} rounds, one name towered over the entire scoreboard: {winner}!',
      'Everybody else was playing for second place, and that honor goes to {second}.',
      'Completing the podium, with plenty to be proud of, is {third}.',
      'The table made {made} bids along the way, but nobody could close that gap.',
      'They tried big bids. They tried brave partners. They probably tried lucky chairs.',
      'None of it worked, because some days the cards simply choose their favorite.',
      'So take a bow, enjoy the bragging rights, and remember that everyone is coming for you next time.',
      'A runaway victory for {winner}!',
    ],
  },
  {
    id: 'comeback', title: 'The Great Comeback', rule: 'The winner was fourth or lower at the halfway point',
    when: (f) => f.rounds > 10 && f.halfRank >= 4,
    lines: [
      'If you stopped watching at halftime, you missed the whole story!',
      'At the midway point, all eyes were on the leader, {halfLeader}.',
      'Our eventual winner was way down the scoreboard, and almost nobody was paying attention.',
      'Big mistake!',
      'Hand by hand, point by point, the climb began.',
      'And in round {lastLeadRound}, the comeback was complete, with a lead that would never be given back.',
      'From the middle of the pack to the very top of the table, your champion is {winner}!',
      'Finishing in second place, and probably still wondering what happened, is {second}.',
      'So here is the lesson for today, card players. Never, ever count anyone out until the last card falls.',
    ],
  },
  {
    id: 'front-runner', title: 'Front Runner', rule: 'The winner took the lead for good in the first half',
    when: (f) => f.rounds > 10 && f.lastLeadRound && f.lastLeadRound <= f.totalRounds / 2,
    lines: [
      'Some players chase the lead. Today, one player simply owned it.',
      'The decisive move came early, in round {lastLeadRound}.',
      'That is when {winner} went to the front, and never looked back!',
      'For the rest of the game, the whole table took turns trying to catch up.',
      'The closest challenger was {second}.',
      'And also in the hunt was {third}.',
      'But staying in front is harder than getting there. Every opponent is watching you, and every bid is a chance to slip.',
      'There was no slip today. Just calm, steady, confident card playing, all the way to the end.',
      'After {rounds} rounds, the front runner became the champion. Congratulations, {winner}!',
    ],
  },
  {
    id: 'seesaw', title: 'Seesaw Battle', rule: 'The lead changed hands 7 times or more',
    when: (f) => f.leadChanges >= 7,
    lines: [
      'Buckle up, because this game was a roller coaster!',
      'The lead changed hands an incredible {leadChanges} times!',
      'Just when somebody got comfortable at the top, somebody else came along and took the seat.',
      'Halfway through, it was {halfLeader} in front.',
      'But a halfway lead has never won anyone a trophy.',
      'The final twist came in round {lastLeadRound}, and this time, the lead was there to stay.',
      'After {rounds} rounds of pure drama, the last player standing on top is {winner}!',
      'Just behind, after a tremendous battle, came {second}.',
      'If your heart is still racing, you are not alone. Somebody pour the tea, and let us all calm down!',
    ],
  },
  {
    id: 'late-steal', title: 'The Late Steal', rule: 'The winner rarely led, then took the lead for good in the last fifth of the game',
    when: (f) => f.rounds > 10 && f.lastLeadRound > f.totalRounds * 0.8 && f.winnerLedShare < 0.4,
    lines: [
      'Check your pockets, everyone, because there has been a robbery at the card table!',
      'For most of this game, the trophy seemed to be heading somewhere else.',
      'There were {rounds} rounds played today, and the one that mattered most came very late.',
      'It was round {lastLeadRound}.',
      'That is when the lead was stolen, and it was never returned.',
      'The one who got away with it? None other than {winner}!',
      'Left looking for clues in second place is {second}.',
      'And a witness to the whole thing, in third, is {third}.',
      'Perfect timing, nerves of steel, and a finish nobody saw coming. Case closed!',
    ],
  },
  {
    id: 'bid-masters', title: 'Promises Kept', rule: 'At least 65 percent of bids were made',
    when: (f) => f.rounds > 10 && f.madeRate >= 0.65,
    lines: [
      'At this table, when somebody made a promise, they kept it!',
      'Out of {rounds} rounds, an impressive {made} bids were made.',
      'That is not luck. That is good judgment, good partners, and a very good memory for cards.',
      'The busiest bidder of them all was {topBidder}, who just could not stay quiet.',
      'But in a game full of accurate bidding, somebody still has to be the best.',
      'And today, the best of the best was {winner}!',
      'Following close enough to applaud, in second place, was {second}.',
      'To the defenders, we feel your pain. You will get your revenge.',
      'For now, let us celebrate a table of players who said it, meant it, and did it!',
    ],
  },
  {
    id: 'broken-bids', title: 'Defenders\' Day', rule: 'At least 42 percent of bids were broken',
    when: (f) => f.rounds > 10 && f.madeRate <= 0.58,
    lines: [
      'Bidders, beware! The defenders came to play today.',
      'A painful {broken} bids were broken in this game.',
      'You could almost hear the hearts cracking around the table.',
      'Confident smiles turned into long silences, and partners suddenly became very interested in the ceiling.',
      'But in the middle of all that wreckage, one player found a way to survive, and to thrive.',
      'Your winner is {winner}!',
      'Also escaping the storm, in second place, is {second}.',
      'And holding on for third, {third}.',
      'So the next time you feel like raising that bid, take a deep breath, look around the table, and remember this game!',
    ],
  },
  {
    id: 'fifty-six-fever', title: 'Fifty-Six Fever', rule: 'At least half of the rounds were bids of 56',
    when: (f) => f.rounds > 10 && f.fiftySixes >= f.totalRounds / 2,
    lines: [
      'Doctor, we have an emergency! This table has caught fifty-six fever!',
      'Why bid small, when you can bid everything?',
      'The maximum bid was called {fiftySixes} times. Yes, you heard that right!',
      'Leading the charge, with the most successful fifty-sixes, was {fiftySixKing}.',
      'Every one of those hands was all or nothing. Glory for some, and heartbreak for others.',
      'And when the fever finally broke, the healthiest score at the table belonged to {winner}!',
      'Second place goes to {second}.',
      'The recommended treatment is plenty of rest, a glass of water, and another game as soon as possible.',
      'Something tells me nobody here wants to be cured!',
    ],
  },
  {
    id: 'bold-champion', title: 'Fortune Favors the Bold', rule: 'The winner also bid the most often',
    when: (f) => f.rounds > 10 && f.topBidder === f.winner,
    lines: [
      'They say fortune favors the bold, and today we have the proof!',
      'Nobody at this table bid more often than {winner}.',
      'While others waited for the perfect hand, our champion went out and made things happen.',
      'It takes courage to bid like that. When you win, the points pour in. When you lose, everybody remembers.',
      'And the reward for all that courage was {winnerMade} successful bids.',
      'It was enough to hold off a strong challenge from {second}.',
      'And another one from {third}.',
      'Big heart, big bids, and now, the biggest score on the board.',
      'The boldest player at the table is also the champion. Take a bow, {winner}!',
    ],
  },
  {
    id: 'quiet-champion', title: 'The Quiet Champion', rule: 'The winner bid less often than the average player',
    when: (f) => f.rounds > 10 && f.winnerBids < f.totalRounds / f.players,
    lines: [
      'Shhh. Listen carefully, because our champion did this quietly.',
      'The loudest voice in the bidding belonged to {topBidder}.',
      'But the loudest voice does not always win the game.',
      'Today\'s winner bid less often than most, picked the right moments, and was a wonderful partner to have.',
      'While everyone else was making noise, the points just kept adding up.',
      'And after {rounds} rounds, there was one very quiet player, sitting at the very top. {winner}!',
      'Second place goes to {second}.',
      'So watch out for the calm ones, my friends. They smile, they nod, they sort their cards.',
      'And then, they take the trophy home!',
    ],
  },
  {
    id: 'marathon', title: 'The Marathon', rule: '45 rounds or more',
    when: (f) => f.totalRounds >= 45,
    lines: [
      'Stretch your legs, everybody. You have just finished a marathon!',
      'This epic lasted {rounds} rounds!',
      'Snacks were eaten. Tea went cold. And somewhere along the way, everybody forgot what time it was.',
      'There were {made} bids made, and {broken} bids broken.',
      'The lead changed {leadChanges} times.',
      'And still, they kept on dealing.',
      'It takes skill to win a short game. To win one like this, you need patience, focus, and a very comfortable chair.',
      'First across the finish line, and still smiling, is {winner}!',
      'The silver medal goes to {second}.',
      'And the bronze goes to {third}.',
      'Now go home, get some sleep, and dream about trumps!',
    ],
  },
  {
    id: 'sprint', title: 'Short and Sweet', rule: '10 rounds or fewer',
    when: (f) => f.totalRounds <= 10,
    lines: [
      'Blink, and you missed it! This game was short, sharp, and very sweet.',
      'There was no time to warm up, and definitely no time to recover from a mistake.',
      'One good hand makes you a hero. One bad hand, and you are suddenly in charge of the snacks.',
      'And the player who was ready from the very first deal was {winner}!',
      'In second place, just warming up, was {second}.',
      'And third place goes to {third}.',
      'It may have been a sprint, but a win is a win, and the scoreboard never forgets.',
      'The cards are still warm. So, who wants a rematch?',
    ],
  },
  {
    id: 'fallen-leader', title: 'So Close, Yet So Far', rule: 'The halfway leader did not win',
    when: (f) => f.rounds > 10 && f.halfLeader && f.halfLeader !== f.winner,
    lines: [
      'This is a story with two chapters.',
      'In chapter one, everything belonged to {halfLeader}.',
      'Leading at halftime, playing with confidence, and maybe, just maybe, planning the victory speech.',
      'But then came chapter two.',
      'The cards turned, the bids got braver, and that lead began to melt away.',
      'By round {lastLeadRound}, there was a new name at the top, and it stayed there.',
      'The hero of chapter two, and the winner of this game, is {winner}!',
      'It is a cruel game sometimes. But every great story needs a twist.',
      'And to our halftime leader, keep that victory speech somewhere safe. You may need it next time!',
    ],
  },
  {
    id: 'climber', title: 'Eyes on the Climber', rule: 'Another player rose 3 places or more after halfway',
    when: (f) => f.rounds > 10 && f.climber,
    lines: [
      'Today, we have a winner, and we also have a climber!',
      'Let us start with the player who made the biggest jump in the second half.',
      'Moving up {climb} places on the scoreboard, give it up for {climber}!',
      'That is how you turn a bad day into a good story.',
      'But there was one spot that was already taken, and that was the very top.',
      'After {rounds} rounds, nobody could move the champion. {winner}!',
      'Next on the podium came {second}.',
      'So whether you finished first, or you simply finished better than you started, you gave us something to cheer about.',
      'Same table, same friends, next game. Who will be climbing then?',
    ],
  },
  {
    id: 'podium-fight', title: 'Fight for Second', rule: 'Second and third are 25 points apart or fewer',
    when: (f) => f.rounds > 10 && f.second && f.third && f.podiumGap <= 25,
    lines: [
      'We will get to the winner in just a moment. But first, did you see that battle for second place?',
      'Only a handful of points separated these two.',
      'Taking the silver, by a whisker, is {second}.',
      'And so close, with the bronze, is {third}.',
      'One different card, and those two names could have been the other way around.',
      'Meanwhile, sitting above all that chaos, with the best view in the house, was the champion.',
      'After {rounds} rounds, and {made} successful bids around the table, the crown belongs to {winner}!',
      'Every point counts, my friends. In first place, in last place, and especially when your neighbor is catching up.',
      'What a podium!',
    ],
  },
  {
    id: 'evening-news', title: 'Breaking News', rule: 'Any game', any: true,
    when: () => true,
    lines: [
      'We interrupt this card game to bring you some breaking news!',
      'Reports are coming in that a new champion has been crowned at the Super Trump table.',
      'Our sources confirm that the winner is {winner}!',
      'Witnesses describe {rounds} rounds of intense bidding, suspicious eyebrows, and several very dramatic sighs.',
      'Officials counted {made} bids made, and {broken} bids broken.',
      'Second place was claimed by {second}.',
      'And third place went to {third}.',
      'When asked for a comment, the other players said that the cards were definitely not shuffled properly.',
      'The investigation continues. The rematch is expected very soon. And now, back to your regular snacks!',
    ],
  },
  {
    id: 'royal-court', title: 'The Royal Court', rule: 'Any game', any: true,
    when: () => true,
    lines: [
      'Hear ye, hear ye! Let the royal court of Super Trump come to order!',
      'The kings have rested, the queens have spoken, and the jacks, as always, caused most of the trouble.',
      'For {rounds} rounds, brave players came forward to claim the throne.',
      'Many bids were made, a few hearts were broken, and at least one partner was given a very stern look.',
      'But there can only be one ruler of this table.',
      'All rise, for the new champion, {winner}!',
      'Standing at the right hand of the throne is {second}.',
      'And guarding the castle gate is {third}.',
      'Long may this reign continue. Or at least, until somebody deals the next hand!',
    ],
  },
  {
    id: 'joint-champions', title: 'Two Crowns', rule: 'First place is tied', tie: true,
    when: (f) => f.tied,
    lines: [
      'Stop the count! No, really, count it again, because we have a tie at the top!',
      'After {rounds} rounds, the scoreboard simply refused to choose a winner.',
      'Same score. Same glory. And absolutely nobody willing to share the trophy.',
      'Sharing the crown today, we have {winner}!',
      'And right alongside, with exactly the same score, {coWinner}!',
      'You can check the maths, you can argue about round one, and you can blame the person who dealt the cards.',
      'It will not change a thing. This game belongs to more than one champion.',
      'There is only one fair way to settle this, and everybody at the table knows what it is.',
      'Shuffle the deck, deal the cards, and let us go again!',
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
      return { id, pause: endsLine ? 0.85 : 0.08, endsLine }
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
