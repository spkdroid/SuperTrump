import { ref, watch } from 'vue'
import { getAudioContext, setSpeechMode, soundEnabled, waitForAudio } from './sound'
import { PHRASES, nameClipId, roundClips } from './voice-lines'
import { REVEAL_CLIPS } from './reveal'

const urls = import.meta.glob('../assets/voice/*.mp3', { eager: true, query: '?url', import: 'default' })
const GAP = 0.1 // seconds between clips

const buffers = new Map()
let playing = []
let latest = 0

function loadClip(ctx, id) {
  if (!buffers.has(id)) {
    const url = urls[`../assets/voice/${id}.mp3`]
    const clip = url
      ? fetch(url)
          .then((res) => (res.ok ? res.arrayBuffer() : Promise.reject(new Error(`HTTP ${res.status}`))))
          .then((data) => ctx.decodeAudioData(data))
      : Promise.reject(new Error(`No recording for ${id}`))
    clip.catch(() => buffers.delete(id)) // allow a retry next round
    buffers.set(id, clip)
  }
  return buffers.get(id)
}

// Fetch the clips a game can need while the round is being entered.
export function preloadAnnouncer(playerNames) {
  const ctx = getAudioContext()
  if (!ctx) return
  for (const id of [...Object.keys(PHRASES), ...REVEAL_CLIPS, ...playerNames.map(nameClipId)]) {
    if (urls[`../assets/voice/${id}.mp3`]) loadClip(ctx, id).catch(() => {})
  }
}

export const summaryState = ref('idle') // idle, loading or playing

export function stopAnnouncer() {
  latest += 1
  playing.forEach((source) => source.stop())
  playing = []
  setSpeechMode(false)
  summaryState.value = 'idle'
}

// Joins separate recordings into one announcement: [{ id, pause }]. Returns when
// each clip starts, plus the end of the last one, in seconds from now. Returns
// null if something else took over while loading.
async function playClips(ctx, clips, delay) {
  const request = latest
  setSpeechMode(true)
  const [loaded] = await Promise.all([
    Promise.all(clips.map(({ id }) => loadClip(ctx, id))),
    waitForAudio(ctx),
  ])
  if (request !== latest || !soundEnabled.value) return null
  const now = ctx.currentTime
  let at = now + delay
  const times = []
  playing = loaded.map((buffer, i) => {
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.connect(ctx.destination)
    source.start(at)
    times.push(at - now)
    at += buffer.duration + clips[i].pause
    return source
  })
  playing.at(-1).onended = () => { if (request === latest) stopAnnouncer() }
  return [...times, at - now]
}

// Sound problems must never get in the way of scoring, so they are only logged.
export async function announceRound(round, nextDeal) {
  stopAnnouncer()
  const ctx = getAudioContext()
  if (!ctx || !round) return
  try {
    await playClips(ctx, roundClips(round, nextDeal).map((id) => ({ id, pause: GAP })), 0.35)
  } catch (err) {
    console.warn('Round announcement skipped:', err.message)
    setSpeechMode(false)
  }
}

// Returns false if the summary could not be played.
export async function playSummary(clips) {
  stopAnnouncer()
  const ctx = getAudioContext()
  if (!ctx) return false
  const request = latest
  summaryState.value = 'loading'
  try {
    const times = await playClips(ctx, clips, 0.1)
    if (!times) return true
    summaryState.value = 'playing'
    return true
  } catch (err) {
    console.warn('Game summary skipped:', err.message)
    if (request === latest) stopAnnouncer()
    return false
  }
}

// Returns the clip times, or null if the reveal has to run without sound. It
// gives up on slow downloads, so that nobody waits long for the result.
export async function playReveal(clips) {
  stopAnnouncer()
  const ctx = getAudioContext()
  if (!ctx) return null
  const request = latest
  let timer
  try {
    return await Promise.race([
      playClips(ctx, clips, 0.6),
      new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('it took too long to load')), 4000) }),
    ])
  } catch (err) {
    console.warn('Winner announcement skipped:', err.message)
    if (request === latest) stopAnnouncer()
    return null
  } finally {
    clearTimeout(timer)
  }
}

watch(soundEnabled, (on) => { if (!on) stopAnnouncer() })
