// Records the announcer clips with ElevenLabs and compresses them with ffmpeg.
//
//   ELEVENLABS_API_KEY=... node scripts/record-voice.mjs                 missing clips only
//   ELEVENLABS_API_KEY=... node scripts/record-voice.mjs name-doss and   re-record these
//   ELEVENLABS_API_KEY=... node scripts/record-voice.mjs --all           re-record everything
//
// The key is only needed here. The app plays the saved files and never sees it.
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PHRASES, PLAYER_NAMES, nameClipId } from '../frontend/src/utils/voice-lines.js'
import { NARRATION, NUMBER_CLIPS, ROLE_CLIPS, SCRIPTS, splitLine } from '../frontend/src/utils/game-summary.js'

const VOICE = 'TX3LPaxmHKxFdv7VOQHJ' // Liam: energetic, American English
const MODEL = 'eleven_multilingual_v2'
const OUT = fileURLToPath(new URL('../frontend/src/assets/voice/', import.meta.url))

// Names spelled the way they should sound, because the voice misreads the real
// spelling. Change one here and re-record it if it is wrong. The name shown in
// the app does not change.
const SAY_AS = {
  'Madhu R': 'Madhoo, R.',
  'Madhu M': 'Madhoo, M.',
  Sunil: 'Soo-neel',
  Mani: 'Mah-nee',
  Sezhian: 'Seh-zhee-yan',
  Singaravelan: 'Singa-ra-vay-lan',
  Ponnusamy: 'Ponnu-sah-mee',
  Malar: 'Mah-lar',
  Nagarajan: 'Naga-rah-jan',
  Nataraj: 'Nata-raaj',
  Doss: 'Dahss',
  Iyenar: 'Iyyanaar',
}

// Text around each narration clip, so joined clips flow like one sentence
const EXAMPLES = { rounds: 'forty', made: 'thirty', broken: 'fifteen', leadChanges: 'seven', fiftySixes: 'twenty', lastLeadRound: 'thirty', winnerMade: 'five', climb: 'four' }
const around = new Map()
for (const { lines } of SCRIPTS) {
  const parts = lines.flatMap(splitLine).map(({ slot, text }) => text || EXAMPLES[slot] || 'Kumar')
  parts.forEach((text, i) => {
    if (!around.has(text)) around.set(text, { previous_text: parts.slice(Math.max(0, i - 3), i).join(' '), next_text: parts.slice(i + 1, i + 3).join(' ') })
  })
}

const clips = new Map([
  ...Object.entries(NARRATION).map(([id, text]) => [id, { text, context: around.get(text), tempo: 0.93 }]),
  ...Object.entries(NUMBER_CLIPS).map(([id, text]) => [id, { text, context: { previous_text: 'After', next_text: 'rounds of play.' } }]),
  ...Object.entries(ROLE_CLIPS).map(([id, text]) => [id, { text, context: { previous_text: 'This round goes to', next_text: 'Congratulations!' } }]),
  ...Object.entries(PHRASES).map(([id, text]) => [id, { text }]),
  ...PLAYER_NAMES.map((name) => [nameClipId(name), { text: SAY_AS[name] || name, isName: true }]),
])

const key = process.env.ELEVENLABS_API_KEY
if (!key) { console.error('Set ELEVENLABS_API_KEY first.'); process.exit(1) }
const args = process.argv.slice(2)
const unknown = args.filter((id) => id !== '--all' && !clips.has(id))
if (unknown.length) { console.error(`Unknown clip: ${unknown.join(', ')}`); process.exit(1) }
const todo = args.includes('--all') ? [...clips.keys()]
  : args.length ? args
  : [...clips.keys()].filter((id) => !existsSync(join(OUT, `${id}.mp3`)))

const temp = mkdtempSync(join(tmpdir(), 'voice-'))
const TRIM = 'silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.04'

async function record(id) {
  const { text, isName, context, tempo } = clips.get(id)
  const body = { text, model_id: MODEL, voice_settings: { stability: 0.5, similarity_boost: 0.8, style: 0.3 } }
  // Surrounding text is not spoken; it gives short clips a natural tone.
  if (context) for (const [k, v] of Object.entries(context)) if (v) body[k] = v
  if (isName) Object.assign(body, { previous_text: 'This round goes to', next_text: 'Congratulations!' })
  if (id === 'and') Object.assign(body, { text: 'and...', previous_text: 'This round goes to Kumar, Elango,', next_text: 'Vijayalingam.' })
  if (isName || id === 'and') body.voice_settings.speed = 0.8 // short words are easy to miss at full speed
  const send = () => fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE}?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: { 'xi-api-key': key, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
  let res = await send()
  for (let wait = 2; res.status === 429 && wait <= 16; wait *= 2) { // busy: slow down
    await new Promise((done) => setTimeout(done, wait * 1000))
    res = await send()
  }
  if (!res.ok) throw new Error(`${id}: HTTP ${res.status} ${(await res.text()).slice(0, 200)}`)
  const raw = join(temp, `${id}.mp3`)
  const wav = join(temp, `${id}.wav`)
  writeFileSync(raw, Buffer.from(await res.arrayBuffer()))
  // Trim silence at both ends, then bring every clip to the same loudness
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', raw, '-af', `${TRIM},areverse,${TRIM},areverse${tempo ? `,atempo=${tempo}` : ''}`, '-ac', '1', wav])
  const stats = spawnSync('ffmpeg', ['-i', wav, '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' }).stderr
  const mean = Number(stats.match(/mean_volume: (-?[\d.]+)/)?.[1])
  if (!Number.isFinite(mean)) throw new Error(`${id}: the recording is empty`)
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', wav, '-af', `volume=${(-18 - mean).toFixed(1)}dB,alimiter=limit=0.89:level=false`,
    '-map_metadata', '-1', '-ar', '44100', '-b:a', '48k', join(OUT, `${id}.mp3`)])
  console.log(`recorded ${id}: "${text}"`)
}

try {
  const queue = [...todo]
  const errors = []
  await Promise.all(Array.from({ length: 3 }, async () => {
    while (queue.length) await record(queue.shift()).catch((err) => errors.push(err.message))
  }))
  console.log(`${todo.length - errors.length} of ${todo.length} recorded`)
  if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1 }
} finally {
  rmSync(temp, { recursive: true, force: true })
}
