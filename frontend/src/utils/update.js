import { ref } from 'vue'

// A tab left open during a deploy keeps running the old app, whose files (voice
// clips, pages) no longer exist on the server. This spots the new version.
export const updateReady = ref(false)

const running = document.querySelector('script[type="module"][src*="/assets/"]')?.getAttribute('src')

async function checkForUpdate() {
  if (!running || updateReady.value || document.hidden) return
  try {
    const res = await fetch('/', { cache: 'no-store' })
    const page = res.ok ? await res.text() : ''
    updateReady.value = page.includes('id="app"') && !page.includes(running)
  } catch {
    // Offline or restarting: try again next time
  }
}

export function watchForUpdates() {
  const timer = setInterval(checkForUpdate, 60000)
  document.addEventListener('visibilitychange', checkForUpdate)
  return () => {
    clearInterval(timer)
    document.removeEventListener('visibilitychange', checkForUpdate)
  }
}
