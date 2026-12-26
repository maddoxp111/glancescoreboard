import '@fontsource-variable/inter/index.css'
import '@fontsource/barlow-condensed/700.css'
import './style.css'
import {
  createIcons,
  ArrowRight,
  Play,
  Pause,
  TimerReset,
  Monitor,
  Undo2,
  Megaphone,
  Airplay,
  Settings2,
  X,
  Check,
  Maximize,
  Volume2,
  VolumeX,
} from 'lucide'
import {
  startGame,
  clock,
  parseTime,
  period,
  timeLeft,
  score,
  pause,
  advance,
  nextLabel,
  sports,
} from './game.js'
import { bright } from './frame.js'
import { setup } from './setup.js'
import { horn, prime, airplay } from './horn.js'
import { publish, watch, code, resume, restore, controlLink } from './sync.js'

const icons = () =>
  createIcons({
    icons: {
      ArrowRight,
      Play,
      Pause,
      TimerReset,
      Monitor,
      Undo2,
      Megaphone,
      Airplay,
      Settings2,
      X,
      Check,
      Maximize,
      Volume2,
      VolumeX,
    },
  })
const icon = (name) => `<i data-lucide="${name}"></i>`
const $ = (s) => document.querySelector(s)
const root = $('main'),
  dialog = $('dialog')
const view = new URLSearchParams(location.search).get('watch')
const escape = (s) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const brand = `<div class="brand"><b><i></i><i></i><i></i></b>Courtside</div>`
const btn = (action, label, cls = '', disabled = false) =>
  `<button data-do="${action}" class="${cls}" ${disabled ? 'disabled' : ''}>${label}</button>`
let game,
  history = [],
  timer,
  wake
function toast(s) {
  clearTimeout(timer)
  $('#toast').textContent = s
  timer = setTimeout(() => ($('#toast').textContent = ''), 3200)
}
async function stayOn() {
  if (wake && !wake.released) return
  try {
    wake = await navigator.wakeLock.request('screen')
  } catch {}
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && game) stayOn()
})
function sound() {
  horn(() => toast('Tap Horn to enable audio'))
}
function dialogBox(title, body) {
  dialog.innerHTML = `<header><h2>${title}</h2><button aria-label="Close" data-do="close">${icon('X')}</button></header>${body}`
  dialog.showModal()
  icons()
}
function glanceLink() {
  return 'http://maglev.proxy.rlwy.net:11252/' + code + '.png'
}
async function checkTiming(label) {
  if (!dialog.open || !label.isConnected) return
  try {
    const r = await fetch('/api/game?format=timing&code=' + code, {
      cache: 'no-store',
      signal: AbortSignal.timeout(5500),
    })
    if (!r.ok) throw Error()
    const { count, age, interval, score: served, clock: sentClock } = await r.json()
    if (!label.isConnected) return
    if (served) {
      const current = game.teams.map((t) => t.score).join('-')
      $('#served').textContent =
        'Last score sent: ' +
        served + (sentClock ? ' · ' + sentClock : '') +
        (current === served ? '' : ' · Phone: ' + current)
    } else $('#served').textContent = ''
    const last = 'Last request ' + Math.floor(age / 1000) + 's ago'
    label.textContent = !count
      ? 'No requests in the last 10 minutes. Check that the saved Glance link matches the one above and that this app is active.'
      : count === 1
        ? last + ' · Waiting for another request'
        : 'Average ' +
          (interval / 1000).toFixed(2) +
          's between requests · ' +
          last
    if (interval > 2500 || age > 5000) {
      label.textContent += '. The panel can show an older score between requests.'
    }
  } catch {
    label.textContent = 'Refresh check unavailable. Retrying…'
  }
  if (dialog.open && label.isConnected)
    setTimeout(() => checkTiming(label), 3000)
}
function display() {
  if (!code)
    return dialogBox(
      'Display',
      '<p>Waiting for the first sync. Check your connection and reopen Display.</p>',
    )
  const url = location.origin + '/?watch=' + code
  dialogBox(
    'Connect display',
    `<h3>Glance Scroll · Studio</h3>
    <img class="panel" src="/api/game?format=panel&code=${code}" alt="Scoreboard snapshot">
    <p>This link stays the same across games and sports. Save it in GLANCE Setup once.</p>
    ${btn('copy', 'Copy Glance link', 'primary')}
    <input class="glance-url" readonly aria-label="Glance link" value="${glanceLink()}">
    <p>Open GLANCE Setup → Apps → Private Apps → +. Paste the link, set width to <strong>192</strong> and request a <strong>1 second</strong> refresh. Check the actual rate below. Select only this app.</p>
    <h3>Glance link activity</h3>
    <strong id="served"></strong>
    <p id="timing">Checking requests…</p>
    <p>This measures downloads from the link. The Scroll controls movement and when it draws each frame. Anyone with the link can see the score.</p>
    <h3>Keep this board</h3>
    <p>Save the private controller link to resume on another phone or after clearing browser data. Anyone with this link can change the score. Keep it out of GLANCE Setup.</p>
    ${btn('backup', 'Copy private controller link')}
    <h3>Live browser display</h3>
    <p>For a fixed board with a ticking clock, open this on a TV, tablet or laptop.</p>
    <div class="row"><a class="button" target="_blank" href="${url}">Open board</a>${btn('copyLink', 'Copy link')}</div>
    <details><summary>Glance Dev Studio</summary><p>Display code <code>${code}</code></p></details>`,
  )
  checkTiming($('#timing'))
  const preview = dialog.querySelector('.panel')
  const refresh = setInterval(() => {
    if (!dialog.open || !preview.isConnected) return clearInterval(refresh)
    if (preview.complete && !document.hidden)
      preview.src = '/api/game?format=panel&code=' + code + '&at=' + Date.now()
  }, 1000)
}
function audioMenu() {
  dialogBox(
    'Buzzer & AirPlay',
    `<p>Keep this screen awake and the controller open. Choose your speaker in iPhone Control Center → AirPlay. Wireless audio may lag.</p>
    ${airplay ? btn('route', icon('Airplay') + ' Choose speaker') : ''}
    ${btn('auto', 'Automatic buzzer · ' + (game.rules.sound ? 'On' : 'Off'))}
    ${btn('horn', icon('Megaphone') + ' Test buzzer', 'primary')}`,
  )
}
function newGame() {
  game = null
  window.scrollTo(0, 0)
  history = []
  setup(
    root,
    (rules, teams) => {
      prime()
      window.scrollTo(0, 0)
      game = startGame(rules, teams)
      stayOn()
      save()
    },
    `<header>${brand}<small>Scoreboard</small></header>`,
    icon,
  )
  icons()
}
function save() {
  render()
  publish(game)
}
function remember() {
  history.push(structuredClone(game))
  if (history.length > 80) history.shift()
}
function team(t, i) {
  const r = game.rules,
    football = r.sport === 'football'
  const stat = (field, title, max = 99) =>
    `<div class="stat"><small>${title}</small><div>${btn('stat ' + i + ' ' + field + ' -1', '−', '', !t[field])}<strong>${t[field]}</strong>${btn('stat ' + i + ' ' + field + ' 1', '+', '', t[field] >= max)}</div></div>`
  return `<article style="--team:${bright(t.color)}">
    <h2>${escape(t.name)}</h2>
    <div class="score">${t.score}</div>
    ${
      view || game.final
        ? ''
        : `<div class="points ${football ? 'football' : ''}">${sports[r.sport].points.map((s) => btn('score ' + i + ' ' + s.split('+')[1], s)).join('')}</div>
    <div class="row fix">${btn('score ' + i + ' -1', '−1', '', !t.score)}${btn('ball ' + i, game.possession === i ? '● Ball' : 'Ball', game.possession === i ? 'active' : '')}</div>
    ${r.fouls ? stat('fouls', 'Fouls') : ''}
    ${r.turnovers ? stat('turnovers', 'Turnovers') : ''}
    ${r.timeouts ? stat('left', 'Timeouts left', r.timeouts) : ''}`
    }
    ${view || game.final ? `<div class="summary">${[game.possession === i ? '● BALL' : '', r.fouls ? 'F ' + t.fouls : '', r.turnovers ? 'GV ' + t.turnovers : '', r.timeouts ? 'T ' + t.left : ''].filter(Boolean).join(' · ')}</div>` : ''}
  </article>`
}
function render() {
  const g = game,
    r = g.rules,
    timed = !r.target,
    live = !view && !g.final
  const football = r.sport === 'football'
  const winner =
    g.teams[0].score === g.teams[1].score
      ? 'Tie game'
      : escape(g.teams[+(g.teams[1].score > g.teams[0].score)].name) + ' wins'
  const header = `<header>${brand}<span id="sync">${view ? 'Live' : $('#sync')?.textContent || 'Connecting'}</span>${view ? btn('full', icon('Maximize')) : btn('display', icon('Monitor') + ' Display')}</header>`
  const clockBlock = `<div class="clock">
    <small>${r.sport} · ${period(g)}</small>
    ${g.final ? `<h1>${winner}</h1>` : timed ? `<div id="digits">${clock(timeLeft(g))}</div>` : `<h1>First to ${r.target}</h1><small>Win by ${r.winBy}</small>`}
    ${live && timed ? `<div class="row clockBtns">${btn('play', g.end ? icon('Pause') + ' Pause' : icon('Play') + ' Start', g.end ? 'amber' : 'primary', !timeLeft(g))}${btn('edit', icon('TimerReset') + ' Set time')}${btn('next', nextLabel(g))}</div>` : ''}
    ${football && !g.final ? `<div class="drive">${view ? `Down ${g.down} · ${g.yards || 'Goal'} to go` : btn('down', 'Down ' + g.down) + btn('yards', (g.yards || 'Goal') + ' to go') + btn('first', '1st & 10')} </div>` : ''}
    </div>`
  root.innerHTML =
    header +
    `<div class="board">${clockBlock}${g.teams.map(team).join('')}</div>` +
    (view
      ? ''
      : `<footer>${btn('undo', icon('Undo2') + ' Undo', '', !history.length)}${btn('horn', icon('Megaphone') + ' Horn')}${btn('audio', icon(r.sound ? 'Volume2' : 'VolumeX') + ' Audio')}${btn('menu', icon('Settings2') + ' Game')}</footer>`)
  icons()
}

function editTime(yards) {
  if (!yards && game.end) {
    pause(game)
    save()
  }
  dialogBox(
    yards ? 'Yards to go' : 'Set clock',
    `<form><label>${yards ? 'Enter 0 for goal' : 'Minutes or MM:SS'}<input required maxlength="5" value="${yards ? game.yards : clock(game.ms)}"></label><button class="primary">Apply</button></form>`,
  )
  const input = dialog.querySelector('input')
  input.select()
  dialog.querySelector('form').onsubmit = (e) => {
    e.preventDefault()
    const value = yards ? Number(input.value) : parseTime(input.value)
    if (!Number.isInteger(value) || value < 0 || (yards && value > 99)) {
      input.setCustomValidity(
        yards ? 'Enter 0 to 99' : 'Enter minutes or MM:SS',
      )
      input.reportValidity()
      input.oninput = () => input.setCustomValidity('')
      return
    }
    remember()
    if (yards) game.yards = value
    else game.ms = value
    dialog.close()
    save()
  }
}
document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-do]')
  if (!el) return
  const [action, index, field, amount] = el.dataset.do.split(' ')
  const i = +index,
    g = game,
    t = g?.teams[i]
  switch (action) {
    case 'close':
      return dialog.close()
    case 'full':
      return document.documentElement.requestFullscreen?.()
    case 'display':
      return display()
    case 'backup':
      try {
        await navigator.clipboard.writeText(controlLink())
        el.textContent = 'Controller link copied'
      } catch {
        prompt('Save your private controller link', controlLink())
      }
      return
    case 'copy':
    case 'copyLink':
      try {
        await navigator.clipboard.writeText(
          action === 'copy'
            ? glanceLink()
            : location.origin + '/?watch=' + code,
        )
        el.textContent = 'Copied ✓'
      } catch {
        if (action === 'copy') dialog.querySelector('input').select()
        else
          prompt(
            'Copy the browser display link',
            location.origin + '/?watch=' + code,
          )
      }
      return
    case 'horn':
      return sound()
    case 'audio':
      return audioMenu()
    case 'route':
      return airplay()
    case 'auto':
      g.rules.sound = !g.rules.sound
      prime()
      save()
      return audioMenu()
    case 'edit':
    case 'yards':
      return editTime(action === 'yards')
    case 'menu':
      return dialogBox(
        'Game',
        `<p>${g.rules.target ? 'First to ' + g.rules.target : g.rules.periods + ' quarters · ' + clock(g.rules.length) + ' each · OT ' + clock(g.rules.ot)}</p>
      ${g.final ? '' : btn('finish', 'End game')}${btn('new', 'New game', 'primary')}`,
      )
    case 'new':
      if (!confirm('Replace this game and return to setup?')) return
      pause(g)
      g.final = true
      publish(g)
      dialog.close()
      return newGame()
    case 'undo': {
      if (!history.length) return
      const old = history.pop()
      if (old.end && old.end !== g.end) pause(old)
      game = old
      return save()
    }
    case 'next':
      if (timeLeft(g) && !confirm(nextLabel(g) + ' with time left?')) return
      break
    case 'finish':
      if (!confirm('End this game?')) return
      dialog.close()
      break
  }
  remember()
  switch (action) {
    case 'play':
      if (g.end) pause(g)
      else {
        prime()
        g.end = Date.now() + g.ms
      }
      break
    case 'next':
      advance(g)
      break
    case 'finish':
      pause(g)
      g.final = true
      break
    case 'score':
      score(g, i, +field)
      if (g.final && g.rules.sound) sound()
      break
    case 'ball':
      g.possession = g.possession === i ? -1 : i
      break
    case 'stat':
      t[field] += Number(amount)
      if (field === 'left' && amount < 0) pause(g)
      break
    case 'first':
      g.down = 1
      g.yards = 10
      break
    case 'down':
      g.down = (g.down % 4) + 1
      break
  }
  save()
})
setInterval(() => {
  if (!game?.end) return
  const left = timeLeft(game)
  if ($('#digits')) $('#digits').textContent = clock(left)
  if (left === 0 && !view) {
    pause(game)
    if (game.rules.sound) sound()
    // Both displays calculate zero from the deadline. An old tab must never
    // publish its own score just because its timer expired.
    render()
  }
}, 80)
if (view) {
  document.body.className = 'viewer'
  root.textContent = 'Connecting to scoreboard…'
  stayOn()
  watch(
    view,
    (g) => {
      game = g
      render()
    },
    () => {
      if ($('#sync')) $('#sync').textContent = 'Offline · last score'
      else root.textContent = 'Waiting for game · check the link'
    },
  )
} else if (localStorage.game || location.hash.startsWith('#control=')) {
  boot()
} else newGame()

async function boot() {
  root.textContent = 'Loading scoreboard…'
  const key = location.hash.slice('#control='.length)
  const restoring = location.hash.startsWith('#control=')
  try {
    if (
      restoring &&
      localStorage.writer &&
      key !== localStorage.writer &&
      !confirm(
        'Switch this phone to the saved board? Save your current controller link before switching.',
      )
    ) {
      window.history.replaceState(null, '', '/')
      return location.reload()
    }
    game = restoring ? await restore(key) : await resume()
    if (restoring) window.history.replaceState(null, '', '/')
    if (!game) {
      game = JSON.parse(localStorage.game)
      save()
    } else {
      if (game.end && !timeLeft(game)) pause(game)
      render()
      $('#sync').textContent = 'Synced'
    }
    stayOn()
  } catch {
    if (!restoring && localStorage.game) {
      game = JSON.parse(localStorage.game)
      render()
      $('#sync').textContent = 'Local score'
    } else {
      root.innerHTML =
        '<p>Could not load this controller. Check the link and connection.</p><a href="/">Return to Courtside</a>'
    }
  }
}
window.addEventListener('hashchange', () => {
  if (location.hash.startsWith('#control=')) location.reload()
})
