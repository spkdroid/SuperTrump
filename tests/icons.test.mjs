import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')

test('every icon the backend sends is bundled by the frontend', () => {
  const backend = readdirSync(new URL('../backend/src', import.meta.url), { recursive: true })
    .filter((file) => file.endsWith('.js'))
    .map((file) => read(`../backend/src/${file}`))
    .join('\n')
  const listed = new Set(read('../frontend/src/icons.js').match(/mdi-[a-z0-9-]+/g))
  const missing = [...new Set(backend.match(/mdi-[a-z0-9-]+/g))].filter((name) => !listed.has(name))
  assert.deepEqual(missing, [])
})
