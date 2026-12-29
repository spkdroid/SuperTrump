import test from 'node:test'
import assert from 'node:assert/strict'
import { NARRATION, SCRIPTS, eligibleScripts, gameFacts, gameSummary, scriptClips, splitLine } from '../frontend/src/utils/game-summary.js'

const NAMES = ['Mani', 'Kumar', 'Sunil', 'Doss', 'Malar']

// Builds a game from the points each player scores per round
function play(perRound, { names = NAMES, id = 1, bids = {} } = {}) {
  const totals = names.map(() => 0)
  const rounds = perRound.map((scores, i) => {
    scores.forEach((s, p) => { totals[p] += s })
    return {
      round_number: i + 1, bidder_id: 1, bid_amount: 30, bid_won: true, ...bids[i + 1],
      participants: scores.map((score, p) => ({ player_id: p + 1, score })),
    }
  })
  const leaderboard = names.map((player_name, p) => ({ player_id: p + 1, player_name, current_score: totals[p] }))
  return [{ id, status: 'completed' }, leaderboard, rounds]
}
const repeat = (n, scores) => Array.from({ length: n }, () => scores)

test('facts describe leads, comebacks and climbers', () => {
  // Kumar leads the first six rounds, then Mani takes over
  const facts = gameFacts(...play([...repeat(6, [0, 40, 20, 10, 5]), ...repeat(6, [90, 0, 0, 0, 30])]))
  assert.equal(facts.winner, 'Mani')
  assert.equal(facts.halfLeader, 'Kumar')
  assert.equal(facts.halfRank, 5)
  assert.equal(facts.leadChanges, 1)
  assert.equal(facts.lastLeadRound, 9)
  assert.equal(facts.second, 'Kumar')
  assert.equal(facts.margin, 300)
})

test('a tie for first only uses the joint winners script', () => {
  const facts = gameFacts(...play(repeat(3, [30, 30, 10, 5, 0])))
  assert.deepEqual(eligibleScripts(facts).map((s) => s.id), ['joint-champions'])
  assert.equal(facts.second, null)
  assert.equal(facts.coWinner, 'Kumar')
})

test('a tie for second drops the sentences that need a second place', () => {
  const facts = gameFacts(...play(repeat(4, [30, 15, 15, 5, 0])))
  assert.equal(facts.second, null)
  assert.equal(facts.third, null)
  const sprint = SCRIPTS.find((s) => s.id === 'sprint')
  assert.equal(scriptClips(sprint, facts).filter((c) => c.endsLine).length, sprint.lines.length - 2)
})

test('players without a recording get a stand-in', () => {
  const [game, board, rounds] = play(repeat(4, [30, 20, 10, 5, 0]), { names: ['New One', 'New Two', 'Sunil', 'Doss', 'Malar'] })
  const ids = gameSummary(game, board, rounds).clips.map((c) => c.id)
  assert.ok(ids.includes('role-winner'))
  assert.ok(ids.includes('role-second'))
})

test('there is no summary without rounds', () => {
  assert.equal(gameSummary(...play([])), null)
})

test('a game always gets the same script, and games differ', () => {
  const pick = (id) => gameSummary(...play([...repeat(6, [0, 40, 20, 10, 5]), ...repeat(6, [90, 0, 0, 0, 30])], { id })).script.id
  assert.equal(pick(4), pick(4))
  assert.ok(new Set([1, 2, 3, 4, 5].map(pick)).size > 1)
})

test('every slot in every script is a known fact, and all text has a clip', () => {
  const facts = gameFacts(...play(repeat(2, [30, 20, 10, 5, 0])))
  const texts = new Set(Object.values(NARRATION))
  for (const { id, lines } of SCRIPTS) {
    for (const part of lines.flatMap(splitLine)) {
      if (part.slot) assert.ok(part.slot in facts, `${id} uses unknown {${part.slot}}`)
      else assert.ok(texts.has(part.text))
    }
  }
})
