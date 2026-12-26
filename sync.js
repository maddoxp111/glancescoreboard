const status = (value) => {
  const el = document.querySelector('#sync')
  if (el) el.textContent = value
}
let waiting = false,
  sending = false
let writer = localStorage.writer
let version = localStorage.boardVersion
export let code = localStorage.boardCode || ''

// The public display ID and the private controller are deliberately different.
// Use the fragment so the private part never travels in a page request.
export function controlLink() {
  return location.origin + '/#control=' + writer
}
async function idFor(key) {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(key),
  )
  return Array.from(new Uint8Array(digest, 0, 8), (n) =>
    n.toString(16).padStart(2, '0'),
  ).join('')
}
async function read(id) {
  const response = await fetch(
    '/api/game?format=json&code=' + encodeURIComponent(id),
    {
      cache: 'no-store',
      signal: AbortSignal.timeout(6500),
    },
  )
  if (!response.ok) throw Error('Cannot load game')
  return response.json()
}
function store(snapshot) {
  localStorage.game = JSON.stringify(snapshot.game)
  version = localStorage.boardVersion = snapshot.version
  delete localStorage.unsent
  return snapshot.game
}
export async function restore(key) {
  if (!/^[a-f0-9]{64}$/.test(key)) throw Error('Invalid controller')
  const id = await idFor(key)
  const snapshot = await read(id)
  writer = localStorage.writer = key
  code = localStorage.boardCode = snapshot.displayCode || id
  return store(snapshot)
}
export async function resume() {
  if (!writer || localStorage.unsent) return null
  return restore(writer)
}

export function publish(game) {
  if (writer !== localStorage.writer) return location.reload()
  if (!writer)
    writer = localStorage.writer = Array.from(
      crypto.getRandomValues(new Uint8Array(32)),
      (n) => n.toString(16).padStart(2, '0'),
    ).join('')
  localStorage.game = JSON.stringify(game)
  localStorage.unsent = '1'
  waiting = true
  status('Saving…')
  send()
}
async function send() {
  if (sending || !waiting) return
  if (writer !== localStorage.writer) return location.reload()
  waiting = false
  sending = true
  const body = localStorage.game
  try {
    const response = await fetch('/api/game', {
      method: 'POST',
      body,
      keepalive: true,
      signal: AbortSignal.timeout(12000),
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + writer,
        ...(version ? { 'X-Board-Version': version } : {}),
      },
    })
    if (writer !== localStorage.writer) return location.reload()
    if (response.status === 409) {
      const current = await read(code || (await idFor(writer)))
      if (JSON.stringify(current.game) !== body) {
        store(current)
        alert(
          'Another controller updated this board. Loading its latest score. Check your last tap.',
        )
        return location.reload()
      }
      code = localStorage.boardCode = current.displayCode || code
      version = localStorage.boardVersion = current.version
    } else {
      if (!response.ok) throw Error()
      const saved = await response.json()
      code = localStorage.boardCode = saved.code
      version = localStorage.boardVersion = saved.version
    }
    if (!waiting && localStorage.game === body) {
      delete localStorage.unsent
      status('Synced')
    }
  } catch {
    waiting = true
    status('Offline · retrying')
    setTimeout(() => {
      sending = false
      send()
    }, 2500)
    return
  }
  sending = false
  if (waiting) send()
}
export async function watch(id, update, failed) {
  try {
    const { game, now } = await read(id)
    if (game.end) game.end += Date.now() - now
    update(game)
  } catch {
    failed()
  }
  setTimeout(() => watch(id, update, failed), document.hidden ? 10000 : 1200)
}
