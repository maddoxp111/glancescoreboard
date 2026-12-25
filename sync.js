const status = (value) => {
  const el = document.querySelector('#sync')
  if (el) el.textContent = value
}
let waiting = false,
  sending = false
export let code = localStorage.boardCode || ''
export function publish(game) {
  localStorage.game = JSON.stringify(game)
  waiting = true
  send()
}
async function send() {
  if (sending || !waiting) return
  waiting = false
  sending = true
  status('Saving…')
  if (!localStorage.writer)
    localStorage.writer = Array.from(
      crypto.getRandomValues(new Uint8Array(32)),
      (n) => n.toString(16).padStart(2, '0'),
    ).join('')
  try {
    const response = await fetch('/api/game', {
      method: 'POST',
      body: localStorage.game,
      signal: AbortSignal.timeout(12000),
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + localStorage.writer,
      },
    })
    if (!response.ok) throw Error()
    code = localStorage.boardCode = (await response.json()).code
    status('Synced')
  } catch {
    waiting = true
    status('Offline · retrying')
    setTimeout(() => {
      sending = false
      send()
    }, 3500)
    return
  }
  sending = false
  if (waiting) send()
}
export async function watch(id, update, failed) {
  try {
    const response = await fetch(
      '/api/game?format=json&code=' + encodeURIComponent(id),
      { cache: 'no-store', signal: AbortSignal.timeout(6500) },
    )
    if (!response.ok) throw Error()
    const { game, now } = await response.json()
    if (game.end) game.end += Date.now() - now
    update(game)
  } catch {
    failed()
  }
  setTimeout(() => watch(id, update, failed), document.hidden ? 10000 : 1200)
}
