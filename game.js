export const sports = {
  basketball: { minutes: 10, timeouts: 5, ot: 5, points: ['+1', '+2', '+3'] },
  football: {
    minutes: 15,
    timeouts: 3,
    ot: 10,
    points: ['TD +6', 'FG +3', '+2', 'PAT +1'],
  },
}

export function parseTime(value) {
  const m = /^(\d{1,2})(?::([0-5]\d))?$/.exec(value.trim())
  return m ? (+m[1] * 60 + Number(m[2] || 0)) * 1000 : NaN
}
export function clock(ms) {
  const seconds = Math.ceil(Math.max(0, ms) / 1000)
  return [Math.floor(seconds / 60), seconds % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(':')
}
export function startGame(rules, teams) {
  return {
    rules,
    teams: teams.map((t) => ({
      ...t,
      score: 0,
      turnovers: 0,
      fouls: 0,
      left: rules.timeouts,
    })),
    period: 1,
    ms: rules.length,
    end: 0,
    possession: -1,
    down: 1,
    yards: 10,
    final: false,
  }
}
export function timeLeft(g, now = Date.now()) {
  return g.end ? Math.max(0, g.end - now) : g.ms
}
export function period(g) {
  if (g.final) return 'FINAL'
  if (g.rules.target) return 'TO ' + g.rules.target
  return g.period <= g.rules.periods
    ? 'Q' + g.period
    : 'OT' + (g.period - g.rules.periods)
}
export function nextLabel(g) {
  if (g.period < g.rules.periods) return 'Next quarter'
  return g.teams[0].score === g.teams[1].score && g.rules.ot
    ? 'Overtime'
    : 'End game'
}
export function pause(g, now = Date.now()) {
  g.ms = timeLeft(g, now)
  g.end = 0
}
export function score(g, i, points) {
  const t = g.teams[i]
  t.score = Math.min(999, Math.max(0, t.score + points))
  const { target, winBy } = g.rules
  if (target && t.score >= target && t.score - g.teams[1 - i].score >= winBy)
    g.final = true
}
export function advance(g) {
  pause(g)
  if (nextLabel(g) === 'End game') {
    g.final = true
    return
  }
  g.ms = ++g.period > g.rules.periods ? g.rules.ot : g.rules.length
  for (const team of g.teams) {
    if (g.rules.resetFouls) team.fouls = 0
    if (
      g.rules.resetTimeouts &&
      g.period === Math.floor(g.rules.periods / 2) + 1 &&
      g.period <= g.rules.periods
    )
      team.left = g.rules.timeouts
  }
}
