import test from 'node:test'
import assert from 'node:assert/strict'
import {
  advance,
  clock,
  nextLabel,
  parseTime,
  pause,
  period,
  score,
  startGame,
  timeLeft,
} from '../game.js'

function game(options = {}) {
  return startGame(
    {
      periods: 2,
      length: 60000,
      ot: 30000,
      timeouts: 3,
      resetTimeouts: true,
      resetFouls: true,
      ...options,
    },
    [{}, {}],
  )
}
test('manual time and subsecond pause', () => {
  assert.equal(parseTime('2:07'), 127000)
  assert.equal(parseTime('10'), 600000)
  assert.ok(Number.isNaN(parseTime('10:60')))
  const g = game()
  g.end = 30000
  assert.equal(clock(timeLeft(g, 10999)), '00:20')
  pause(g, 10999)
  assert.equal(timeLeft(g, 80000), 19001)
})
test('halftime reset, tied regulation and multiple overtimes', () => {
  const g = game()
  g.teams[0].left = 1
  g.teams[0].fouls = 4
  advance(g)
  assert.equal(g.teams[0].left, 3)
  assert.equal(g.teams[0].fouls, 0)
  assert.equal(nextLabel(g), 'Overtime')
  advance(g)
  assert.equal(period(g), 'OT1')
  assert.equal(g.ms, 30000)
  advance(g)
  assert.equal(period(g), 'OT2')
  score(g, 1, 6)
  advance(g)
  assert.equal(period(g), 'FINAL')
})
test('first to 21 can run past the target', () => {
  const g = game({ target: 21, winBy: 2 })
  score(g, 1, 20)
  score(g, 0, 21)
  assert.ok(!g.final)
  score(g, 1, 3)
  assert.ok(g.final)
})
test('one point lead can win without the two point rule', () => {
  const g = game({ target: 7, winBy: 1 })
  score(g, 0, 6)
  score(g, 1, 7)
  assert.ok(g.final)
})
