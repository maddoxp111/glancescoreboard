import { sports, parseTime } from './game.js'

const artwork = {
  basketball: `<circle cx="53" cy="51" r="43"/><path d="M11 51h84M53 8v86M23 20q40 31 0 62M83 20q-40 31 0 62"/>`,
  football: `<path d="M7 51Q53 -16 99 51Q53 118 7 51ZM24 32v38M82 32v38M36 51h34M41 45v12M49 45v12M57 45v12M65 45v12"/>`,
}
const teams = ['Home', 'Away']
const choose = (key, values) =>
  `<div class="choices">${values.map(([id, title], i) => `<label><input type="radio" name="${key}" value="${id}" ${i ? '' : 'checked'}><span>${title}</span></label>`).join('')}</div>`
const toggle = (name, title, checked = true) =>
  `<label class="toggle">${title}<input type="checkbox" role="switch" name="${name}" ${checked ? 'checked' : ''}></label>`
const num = (key, title, value, max = 99) =>
  `<label>${title}<input type="number" inputmode="numeric" name="${key}" value="${value}" min="1" max="${max}" required></label>`
const time = (name, title, value) =>
  `<label>${title}<input name="${name}" value="${value}:00" maxlength="5" required pattern="[0-9]{1,2}(:[0-5][0-9])?" title="Minutes or MM:SS"></label>`

export function setup(root, begin, header, icon) {
  root.innerHTML =
    header +
    `<form id="setup">
    <h1>Game setup</h1>
    <div class="sport">${choose(
      'sport',
      Object.keys(artwork).map((s) => [
        s,
        `<svg aria-hidden="true" viewBox="0 0 106 102">${artwork[s]}</svg>${s}`,
      ]),
    )}</div>
    <section><h2>Teams</h2>
      <div class="row">${teams
        .map(
          (name, i) => `<div class="team"><label for="team${i}">${name}</label>
      <div class="name"><input type="color" aria-label="${name} color" name="color${i}" value="${i ? '#ff694f' : '#47c5ff'}">
      <input aria-label="${name} team" id="team${i}" name="team${i}" maxlength="16" placeholder="${name}" autocomplete="off"></div></div>`,
        )
        .join('')}</div>
    </section>
    <section><h2>Game rules</h2>
    ${choose('mode', [
      ['timed', 'Timed'],
      ['target', 'First to'],
    ])}
    <fieldset id="timed" class="row">${num('periods', 'Quarters', 4, 12)}${time('duration', 'Quarter', 10)}${time('ot', 'Overtime', 5)}</fieldset>
    <fieldset id="target" class="row">${num('points', 'Target score', 21, 998)}${toggle('two', 'Win by 2')}</fieldset>
    ${toggle('fouls', 'Track fouls')}
    <fieldset id="foulOpts">${toggle('resetFouls', 'Reset each quarter')}</fieldset>
    ${toggle('turnovers', 'Track turnovers', false)}
    ${toggle('timeouts', 'Timeouts')}
    <fieldset id="timeoutOpts">${num('count', 'Timeouts per team', 5)}${toggle('half', 'Reset at halftime', false)}</fieldset>
    ${toggle('sound', 'Automatic buzzer')}
    </section>
    <div class="sticky"><button class="primary">Start game ${icon('ArrowRight')}</button></div>
    </form>`
  const f = root.querySelector('form'),
    e = f.elements
  function show(id, yes) {
    const el = document.getElementById(id)
    el.hidden = el.disabled = !yes
  }
  function update(event) {
    const timed = e.mode.value === 'timed'
    if (event?.target.name === 'sport') {
      const s = sports[e.sport.value]
      e.duration.value = s.minutes + ':00'
      e.ot.value = s.ot + ':00'
      e.count.value = s.timeouts
      e.half.checked = e.sport.value === 'football'
      e.fouls.checked = !e.half.checked
    }
    show('timed', timed)
    show('target', !timed)
    show('foulOpts', timed && e.fouls.checked)
    show('timeoutOpts', e.timeouts.checked)
    e.half.parentElement.hidden = !timed || +e.periods.value === 1
    e.duration.setCustomValidity(
      timed && !parseTime(e.duration.value)
        ? 'Enter a positive time, like 8:00'
        : '',
    )
  }
  f.oninput = update
  update()
  f.onsubmit = (event) => {
    event.preventDefault()
    const timed = e.mode.value === 'timed'
    begin(
      {
        sport: e.sport.value,
        periods: +e.periods.value,
        length: timed ? parseTime(e.duration.value) : 0,
        ot: timed ? parseTime(e.ot.value) : 0,
        target: timed ? 0 : +e.points.value,
        winBy: e.two.checked ? 2 : 1,
        fouls: e.fouls.checked,
        resetFouls: e.resetFouls.checked,
        turnovers: e.turnovers.checked,
        timeouts: e.timeouts.checked ? +e.count.value : 0,
        resetTimeouts: e.half.checked,
        sound: e.sound.checked,
      },
      teams.map((name, i) => ({
        name: e['team' + i].value.trim() || name,
        color: e['color' + i].value,
      })),
    )
  }
}
