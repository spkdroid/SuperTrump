import { readdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import * as mdi from '@mdi/js'

const ID = 'virtual:used-icons'
const SRC = fileURLToPath(new URL('./src', import.meta.url))
const require = createRequire(import.meta.url)

// Bundles SVG paths for only the icons the app uses, instead of the full icon
// font. Icon names must be written out in full in src/ (e.g. 'mdi-crown').
export default function usedIcons() {
  return {
    name: 'used-icons',
    resolveId: (id) => (id === ID ? '\0' + ID : null),
    load(id) {
      if (id !== '\0' + ID) return null
      const files = readdirSync(SRC, { recursive: true })
        .filter((file) => /\.(vue|js)$/.test(file))
        .map((file) => `${SRC}/${file}`)
      files.forEach((file) => this.addWatchFile(file))
      files.push(require.resolve('vuetify/iconsets/mdi')) // Vuetify's own icons

      const names = new Set(
        files.flatMap((file) => readFileSync(file, 'utf8').match(/\bmdi-[a-z0-9]+(?:-[a-z0-9]+)*/g) ?? []),
      )
      const paths = {}
      for (const name of names) {
        const key = name.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase())
        if (mdi[key]) paths[name] = mdi[key]
        else this.warn(`Unknown icon: ${name}`)
      }
      return `export default ${JSON.stringify(paths)}`
    },
  }
}
