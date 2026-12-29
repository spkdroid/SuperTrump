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
      'Oh man, are you kidding me? What a finish! I still can\'t sit down. This one was tight, folks. Like, crazy tight.',
      'Rounds played? {rounds}!',
      'And after all that, there\'s basically nothing between the top two. In one corner, you\'ve got... {winner}!',
      'And right there, not backing off one bit... {second}!',
      'Lead changes? {leadChanges}!',
      'You could not look away. One more made bid, one lousy card, and we\'re talking about a totally different winner right now.',
      'But hey, somebody had to take it. And by a hair, by a whisker, it goes to... {winner}!',
      'Tough break for second place, but come on, that was awesome to watch. You know what? Run it back. Seriously, somebody deal the cards, let\'s go again!',
    ],
  },
  {
    id: 'landslide', title: 'Blowout', rule: 'The winner is ahead by 150 points or more',
    when: (f) => f.margin >= 150,
    lines: [
      'Whoa, whoa, whoa. Somebody check the scoreboard, because that was a blowout! That wasn\'t even close, folks.',
      'Running away with it, all by themselves out there... {winner}!',
      'I mean, what do you even do about that? They tried big bids. They tried switching partners. I\'m pretty sure somebody tried switching chairs. Nothing worked!',
      'Best of the rest today... {second}!',
      'And grabbing that third spot... {third}!',
      'Nice effort, but let\'s be honest, everybody else was playing for second. Some days you\'re just on fire, and every card you touch turns into points.',
      'So go ahead, talk some trash, you\'ve earned it. But heads up, because next game, everybody at this table is coming for you.',
      'What a performance from... {winner}!',
    ],
  },
  {
    id: 'comeback', title: 'The Comeback', rule: 'The winner was fourth or lower at the halfway point',
    when: (f) => f.rounds > 10 && f.halfRank >= 4,
    lines: [
      'Okay, if you left at halftime, I feel bad for you, because you missed the whole thing! What a comeback!',
      'So let\'s rewind. Halfway through, the player out in front was... {halfLeader}!',
      'And our winner? Not even in the top three. Nobody was talking about them. Nobody was worried. Big mistake!',
      'Because then they got hot. A good hand here, a big bid there, and all of a sudden, it\'s a ball game!',
      'They grabbed the lead for good in round... {lastLeadRound}!',
      'And that was it. Lights out. Your comeback champ, ladies and gentlemen... {winner}!',
      'In second, probably still going, wait, what just happened... {second}!',
      'That\'s why you play all the rounds, folks. You\'re never out of it. Never! Man, I love this game.',
    ],
  },
  {
    id: 'front-runner', title: 'Start to Finish', rule: 'The winner took the lead for good in the first half',
    when: (f) => f.rounds > 10 && f.lastLeadRound && f.lastLeadRound <= f.totalRounds / 2,
    lines: [
      'You want to know how to win a card game? Get out in front, and just don\'t let go. That\'s what we saw today!',
      'The lead was locked up early, all the way back in round... {lastLeadRound}!',
      'And after that? Good luck catching... {winner}!',
      'Everybody took a shot at it. Big bids, sneaky bids, you name it. And every single time, the leader had an answer.',
      'The closest anybody got was... {second}!',
      'And hanging in there for third... {third}!',
      'Look, playing from ahead is not easy. You\'ve got the whole table gunning for you, and one bad stretch, you\'re toast. But there was no bad stretch. Just solid cards, all game long.',
      'Pretty much start to finish, folks. That\'s how it\'s done. Give it up for... {winner}!',
    ],
  },
  {
    id: 'seesaw', title: 'Back and Forth', rule: 'The lead changed hands 7 times or more',
    when: (f) => f.leadChanges >= 7,
    lines: [
      'Oh boy, buckle up, because this one was all over the place! Back and forth, back and forth. I\'m dizzy just looking at the scoreboard!',
      'You want to know how many times the lead changed? {leadChanges}!',
      'Unbelievable! Every time somebody got comfy up top, boom, here comes somebody else.',
      'At the half, it was... {halfLeader}!',
      'But come on, nobody hands out trophies at halftime. We still had a ton of cards to play.',
      'The last big swing came in round... {lastLeadRound}!',
      'And this time, it stuck! When the music stopped, the one still standing was... {winner}!',
      'Right behind, after one heck of a fight... {second}!',
      'Whew! I need a snack, I need some water, and I need to see that again. What a game!',
    ],
  },
  {
    id: 'late-steal', title: 'Stolen at the Buzzer', rule: 'The winner rarely led, then took the lead for good in the last fifth of the game',
    when: (f) => f.rounds > 10 && f.lastLeadRound > f.totalRounds * 0.8 && f.winnerLedShare < 0.4,
    lines: [
      'Oh, no way. No way! Did you see that? They stole it! They stole it right at the end!',
      'For most of this game, our winner was just hanging around, hanging around, waiting for a shot.',
      'Total rounds today? {rounds}!',
      'And when did the lead finally flip for good? Round... {lastLeadRound}!',
      'Talk about clutch! That\'s ice in your veins right there. The one who pulled it off... {winner}!',
      'And man, you\'ve got to feel for second place... {second}!',
      'Rounding out the top three... {third}!',
      'That\'s a heartbreaker for some folks, and a story somebody\'s going to be telling for a long, long time. You know they\'re not going to shut up about it. And honestly? I wouldn\'t either!',
    ],
  },
  {
    id: 'bid-masters', title: 'Money in the Bank', rule: 'At least 65 percent of bids were made',
    when: (f) => f.rounds > 10 && f.madeRate >= 0.65,
    lines: [
      'All right, these folks can play! I\'m telling you, if somebody called a bid today, you could pretty much put it in the bank.',
      'Total rounds? {rounds}!',
      'And bids made? {made}!',
      'That is some seriously good card playing. Great calls, great partners, and nobody falling asleep at the wheel.',
      'The one who just could not stop bidding... {topBidder}!',
      'Hey, you miss every shot you don\'t take, right?',
      'But when you add it all up, top of the board, it\'s... {winner}!',
      'And not far off the pace... {second}!',
      'Now, if you were on defense today, yeah, rough day at the office. Shake it off. You\'ll get them next time. But for the bidders? Oh, that was a clinic!',
    ],
  },
  {
    id: 'broken-bids', title: 'Defense Wins', rule: 'At least 42 percent of bids were broken',
    when: (f) => f.rounds > 10 && f.madeRate <= 0.58,
    lines: [
      'Defense! Defense! Oh, I love it! If you came here to make easy bids today, sorry, wrong table!',
      'You want to know how many bids got shut down? {broken}!',
      'Ouch! I mean, you could see it on their faces. Big smile, big bid, and then, uh oh. Here comes the defense!',
      'And partners were just staring at the ceiling, like, hey, don\'t look at me.',
      'So who made it out of there in one piece? Your winner... {winner}!',
      'Also hanging tough, in second... {second}!',
      'And in third... {third}!',
      'That was a grind, folks. Nothing came easy out there. So next time you get that itch to bump up the bid? Maybe, just maybe, take a breath and count your cards first!',
    ],
  },
  {
    id: 'fifty-six-fever', title: 'Going Big', rule: 'At least half of the rounds were bids of 56',
    when: (f) => f.rounds > 10 && f.fiftySixes >= f.totalRounds / 2,
    lines: [
      'Okay, does anybody at this table know how to bid small? No? Didn\'t think so! These folks were swinging for the fences all day long!',
      'Guess how many times somebody went for the full fifty-six. {fiftySixes}!',
      'That\'s nuts! That is absolutely nuts! It\'s all or nothing, every single time, and nobody even blinked.',
      'The big hitter, with the most fifty-sixes in the bag... {fiftySixKing}!',
      'Some of those were beautiful. And some of them, oh, they hurt. You hate to see it.',
      'But when the smoke cleared, sitting on top of the pile... {winner}!',
      'And in second... {second}!',
      'Go big or go home, right? Well, nobody went home. They just kept going big! I\'m exhausted, and I wasn\'t even playing.',
    ],
  },
  {
    id: 'bold-champion', title: 'Shooters Shoot', rule: 'The winner also bid the most often',
    when: (f) => f.rounds > 10 && f.topBidder === f.winner,
    lines: [
      'You know what they say. Shooters shoot! And we had one player today who just would not stop shooting.',
      'More bids than anybody else at the table... {winner}!',
      'Everybody else is sitting there, waiting for the perfect hand, and this one\'s like, nah, I\'m good, let\'s go!',
      'Bids made by the champ? {winnerMade}!',
      'And look, that takes guts. You miss a big one, and trust me, nobody lets you forget it. Didn\'t matter. Next hand, right back at it!',
      'They had to hold off a really good run from... {second}!',
      'And from... {third}!',
      'But today, the biggest risk taker gets the biggest prize. I love it. That is how you win a card game. Take a lap... {winner}!',
    ],
  },
  {
    id: 'quiet-champion', title: 'Under the Radar', rule: 'The winner bid less often than the average player',
    when: (f) => f.rounds > 10 && f.winnerBids < f.totalRounds / f.players,
    lines: [
      'Okay, who had this one on their list? Be honest. Because our winner came in totally under the radar!',
      'All the noise today was coming from... {topBidder}!',
      'Bid after bid after bid. Everybody\'s watching that, and meanwhile, somebody else is just quietly stacking up points.',
      'Didn\'t bid a lot. Didn\'t say a lot. Just showed up, helped out the team, and picked the right spots. And boom, top of the board... {winner}!',
      'Where did that come from?',
      'And in second place... {second}!',
      'I\'m telling you, folks, it\'s always the quiet ones. They\'re smiling, they\'re sorting their cards, they\'re asking if you want some tea. And then they beat you! Every time! So next game, keep an eye on that one.',
    ],
  },
  {
    id: 'marathon', title: 'Going the Distance', rule: '45 rounds or more',
    when: (f) => f.totalRounds >= 45,
    lines: [
      'Is everybody still awake? Hello? Wow, what a long one! We are deep, deep into overtime here, folks!',
      'Rounds played? {rounds}!',
      'My goodness! Bids made? {made}!',
      'Bids busted? {broken}!',
      'The snacks are gone. The tea\'s cold. Somebody\'s leg is definitely asleep. And they just kept dealing!',
      'You can get lucky in a short game. But in one this long? No chance. You\'ve got to earn it, and nobody earned it more than... {winner}!',
      'Going the distance for second... {second}!',
      'And hanging on for third... {third}!',
      'Everybody get up, stretch it out, drink some water. You left it all on the table today. Great stuff. Now go get some sleep!',
    ],
  },
  {
    id: 'sprint', title: 'Quick One', rule: '10 rounds or fewer',
    when: (f) => f.totalRounds <= 10,
    lines: [
      'Wait, that\'s it? It\'s over already? I just sat down! Wow, that was a quick one, folks.',
      'No warm up, no feeling it out, just straight into it. And in a short game like this, you mess up one hand, and you are cooked.',
      'So who came out of the gate swinging? Your winner... {winner}!',
      'Boom! Just like that! In and out, thanks for coming!',
      'In second, probably just getting loose... {second}!',
      'And in third... {third}!',
      'Now, I know what everybody\'s thinking. That was too short, that doesn\'t count. Hey, a win\'s a win! It\'s on the board, and it\'s staying there. But if you don\'t like it, you know what to do. The cards are right there. So, are we doing this again, or what?',
    ],
  },
  {
    id: 'fallen-leader', title: 'So Close', rule: 'The halfway leader did not win',
    when: (f) => f.rounds > 10 && f.halfLeader && f.halfLeader !== f.winner,
    lines: [
      'Oh, this one\'s going to sting. This was a tale of two halves, folks, and boy, were they different!',
      'First half? All about... {halfLeader}!',
      'Leading at the break, feeling good, probably already thinking about what to say in the group chat.',
      'And then the second half happened. The cards went cold, everybody else woke up, and that lead? Gone!',
      'The new leader took over for good in round... {lastLeadRound}!',
      'And never gave it back! Your winner... {winner}!',
      'What a turnaround! That\'s just how it goes sometimes. You\'re up, you\'re cruising, and then, bam, you\'re not.',
      'So to our halftime leader, hey, keep your head up. You were right there. And don\'t delete that group chat message just yet. Save it for next time!',
    ],
  },
  {
    id: 'climber', title: 'On the Move', rule: 'Another player rose 3 places or more after halfway',
    when: (f) => f.rounds > 10 && f.climber,
    lines: [
      'We\'ll get to the winner in a sec, but first, can we talk about the second half that somebody just had?',
      'Coming from way back and flying up the board... {climber}!',
      'Places gained after halftime? {climb}!',
      'Are you serious? That\'s a heater! They were dead and buried at the half, and they just kept coming. I love to see that.',
      'But the top spot? Yeah, that one was taken. Your winner today... {winner}!',
      'Rock solid. You come at the champ, you\'d better bring it.',
      'And in second place... {second}!',
      'Man, good stuff all around the table today. Some folks won it, some folks climbed, and some folks, well, they brought really good snacks. Same time next game? I\'ll be here!',
    ],
  },
  {
    id: 'podium-fight', title: 'Battle for Second', rule: 'Second and third are 25 points apart or fewer',
    when: (f) => f.rounds > 10 && f.second && f.third && f.podiumGap <= 25,
    lines: [
      'Okay, okay, we\'ve got a winner, but hold on. Did anybody see that fight for second place? That was wild!',
      'Two players, a handful of points, and neither one\'s giving an inch. Just squeaking by, it\'s... {second}!',
      'And oh, so close, in third... {third}!',
      'One hand! One hand goes the other way, and those two are flipped. That\'s going to bug somebody all the way home.',
      'And meanwhile, up top, just chilling, enjoying the show... {winner}!',
      'That\'s your champ, folks! Bids made around the table today? {made}!',
      'And every single one of them mattered. See, that\'s the thing about this game. You think a couple of points is no big deal, and then it is. It\'s always a big deal! What a battle!',
    ],
  },
  {
    id: 'highlight-reel', title: 'Highlight Reel', rule: 'Any game', any: true,
    when: () => true,
    lines: [
      'All right, welcome back, everybody! If you\'re just joining us, oh, you missed a good one. Let\'s get you caught up.',
      'Coming out on top today... {winner}!',
      'Let\'s go! Great cards, great timing, and yeah, maybe a little bit of luck. We\'ll take it!',
      'Rounds played? {rounds}!',
      'Bids made? {made}!',
      'Second place goes to... {second}!',
      'And in third... {third}!',
      'We had good calls. We had bad calls. We had somebody asking, wait, what\'s trump again? Every game, folks. Every single game!',
      'And I\'m hearing the losing side wants a recount, a reshuffle, and a rematch. Well, two out of three\'s not happening. But the rematch? Oh, we can do that!',
    ],
  },
  {
    id: 'post-game', title: 'Post-Game Show', rule: 'Any game', any: true,
    when: () => true,
    lines: [
      'And that\'s the game! That\'s the game, folks! Put the cards down, it\'s all over!',
      'Let\'s hear it for your winner... {winner}!',
      'Yes! What a day! You can wipe that grin off your face now. Actually, you know what? Don\'t. Enjoy it!',
      'Coming in second... {second}!',
      'And in the third spot... {third}!',
      'Nice work up there! Everybody else, hey, it happens. Blame the cards. Blame your partner. Blame whoever was shuffling. That\'s what I\'d do!',
      'We had some laughs, we had some arguments, and I think somebody still owes somebody a trick. But that\'s why we play, right?',
      'So grab a drink, grab a snack, and get back here. Because I don\'t know about you, but I\'ve got time for one more!',
    ],
  },
  {
    id: 'joint-champions', title: 'Dead Heat', rule: 'First place is tied', tie: true,
    when: (f) => f.tied,
    lines: [
      'Hold on, hold on, hold on. Is that right? Can somebody double check that? It\'s a tie! We have got a tie at the top!',
      'Rounds played? {rounds}!',
      'All those hands, all those points, and we still don\'t have one winner. You can\'t make this stuff up!',
      'So up top, you\'ve got... {winner}!',
      'And with the exact same score... {coWinner}!',
      'Wow! What are the odds? Go ahead, check the math. Check it twice. Everybody\'s going to be thinking about that one bid they should\'ve made.',
      'So what do we do now? Flip a coin? Arm wrestle? Nah. Come on, you know what we\'ve got to do.',
      'Shuffle them up, deal them out, and let\'s settle this thing. One more game! Let\'s go!',
    ],
  },
]

// Spoken instead of a name when a player has no recording.
export const ROLE_CLIPS = {
  'role-winner': 'our champ',
  'role-second': 'the runner-up',
  'role-third': 'our number three',
  'role-player': 'one very brave player',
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
      return { id, pause: endsLine ? 0.25 : 0.08, endsLine }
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
