// The winner reveal after the last round: third place, second place, then the
// winner. It uses clips that are already recorded for rounds and summaries.
import { ROLE_CLIPS, narrationClip } from './game-summary.js'
import { PLAYER_NAMES, nameClipId, roundClips } from './voice-lines.js'

const recorded = new Set(PLAYER_NAMES.map(nameClipId))
const PLACES = [
  { rank: 3, line: 'And in third...', role: 'role-third' },
  { rank: 2, line: 'In second place...', role: 'role-second' },
  { rank: 1, line: 'Your winner today is...', role: 'role-winner' },
]
const JOINT_LINE = 'So at the top, we have...'

export const REVEAL_CLIPS = [
  ...[...PLACES.map((place) => place.line), JOINT_LINE].map(narrationClip),
  ...Object.keys(ROLE_CLIPS),
]

// Returns [{ id, pause, rank?, player? }]. `rank` marks the clip that opens a
// place and `player` the clip that says a name, so the board can follow along.
// `lastRound` is the round to call first, when one was just saved.
export function revealClips(leaderboard, lastRound = null, random = Math.random) {
  const intro = lastRound ? roundClips(lastRound, [], random).map((id) => ({ id, pause: 0.1 })) : []
  if (intro.length) intro.at(-1).pause = 1

  return [...intro, ...PLACES.flatMap(({ rank, line, role }) => {
    const players = leaderboard.filter((p) => Number(p.final_rank || p.rank) === rank)
    if (!players.length) return []
    const joint = rank === 1 && players.length > 1
    const clips = [{ id: narrationClip(joint ? JOINT_LINE : line), pause: rank === 1 ? 0.7 : 0.25, rank }]
    players.forEach((player, i) => {
      if (i && i === players.length - 1) clips.push({ id: 'and', pause: 0.1 })
      const id = nameClipId(player.player_name)
      clips.push({ id: recorded.has(id) ? id : role, pause: 0.15, player: player.player_id })
    })
    clips.at(-1).pause = 0.9
    return clips
  })]
}

// Start time of each clip in seconds, plus the end, for when there is no sound.
export function silentTimes(clips) {
  let at = clips[0]?.rank ? 1.2 : 2.4 // time to read the last round's result
  const starts = clips.filter((clip) => clip.rank || clip.player).map((clip) => {
    const start = at
    at += clip.player ? 1.3 : 0.9
    return [clip, start]
  })
  const times = new Map(starts)
  return [...clips.map((clip) => times.get(clip) ?? 0), at]
}
