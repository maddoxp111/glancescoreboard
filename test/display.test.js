import test from 'node:test'
import assert from 'node:assert/strict'
import { PNG } from 'pngjs'
import { startGame } from '../game.js'
import { frame } from '../frame.js'
import { panel } from '../png.js'

test('a crowded Studio frame and a large-score frame fit between dividers', () => {
  const rules = {
    sport: 'football',
    periods: 4,
    length: 5999000,
    turnovers: true,
    fouls: true,
    timeouts: 99,
  }
  const game = startGame(
    rules,
    ['WASHINGTON', 'WOLVES'].map((name) => ({ name, color: '#112233' })),
  )
  game.teams.forEach((t) =>
    Object.assign(t, { score: 999, fouls: 99, turnovers: 99 }),
  )
  game.possession = 0
  game.yards = 99
  for (const big of [false, true]) {
    rules.fouls = rules.turnovers = !big
    const b = frame(game)
    assert.equal(b.teams[0].stats, big ? '' : 'F99 GV99 T99')
    assert.equal(b.bottom, '1ST & 99')
    const image = PNG.sync.read(panel(b))
    assert.equal(image.width, 192)
    assert.equal(image.height, 32)
    for (const x of [64, 127])
      for (let y = 2; y < 30; y++) {
        const index = 4 * (y * 192 + x)
        assert.equal(image.data.toString('hex', index, index + 3), '26343f')
      }
    const whiteBottom = image.data
      .subarray(31 * 192 * 4, (31 * 192 + 64) * 4)
      .includes(Buffer.from([255, 255, 255, 255]))
    assert.equal(whiteBottom, big)
  }
})
