import { createHash } from 'node:crypto'
import { get, put, BlobPreconditionFailedError } from '@vercel/blob'
import { z } from 'zod'
import { frame } from '../frame.js'
import { panel } from '../png.js'

const num = (max, min = 0) => z.int().min(min).max(max)
const bool = z.boolean()
const schema = z.object({
  rules: z.object({
    sport: z.enum(['basketball', 'football']),
    periods: num(12, 1),
    length: num(5999000),
    ot: num(5999000),
    target: num(998),
    winBy: num(2, 1),
    fouls: bool,
    turnovers: bool,
    resetFouls: bool,
    timeouts: num(99),
    resetTimeouts: bool,
    sound: bool,
  }),
  teams: z
    .array(
      z.object({
        name: z.string().max(16),
        color: z.string().regex(/^#[0-9a-f]{6}$/i),
        score: num(999),
        fouls: num(99),
        turnovers: num(99),
        left: num(99),
      }),
    )
    .length(2),
  period: num(999, 1),
  ms: num(5999000),
  end: num(9999999999999),
  possession: num(1, -1),
  down: num(4, 1),
  yards: num(99),
  final: bool,
})
// Pair a previously installed panel and its replacement controller without
// rotating either URL or copying stale game data over the current snapshot.
function boardFor(id) {
  const pair = process.env.COURTSIDE_PAIR || ''
  if (/^[a-f0-9]{16}:[a-f0-9]{16}$/.test(pair)) {
    const [storage, display] = pair.split(':')
    if (id === storage || id === display) return { storage, display }
  }
  return { storage: id, display: id }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store')
  try {
    if (req.method === 'POST') {
      const token = req.headers.authorization?.match(
        /^Bearer ([a-f0-9]{64})$/,
      )?.[1]
      if (!token) return res.status(401).end()
      if (
        !req.headers['content-type']?.startsWith('application/json') ||
        Number(req.headers['content-length']) > 4096
      )
        return res.status(400).end()
      const result = schema.safeParse(req.body)
      if (!result.success) return res.status(422).end()
      const code = createHash('sha256').update(token).digest('hex').slice(0, 16)
      const { storage, display } = boardFor(code)
      const previous = req.headers['x-board-version']
      if (code !== storage && !previous) return res.status(409).end()
      const saved = await put(
        'games/' + storage + '.json',
        JSON.stringify(result.data),
        {
          access: 'private',
          allowOverwrite: true,
          ...(previous ? { ifMatch: previous } : {}),
          addRandomSuffix: false,
          contentType: 'application/json',
        },
      )
      return res.json({ code: display, version: saved.etag })
    }
    if (req.method !== 'GET') return res.status(405).end()
    const { code, format } = req.query
    if (typeof code !== 'string' || !/^[0-9a-f]{16}$/.test(code))
      return res.status(400).end()
    const { storage, display } = boardFor(code)
    if (format === 'timing') {
      const timing = await fetch(
        'http://maglev.proxy.rlwy.net:11252/' + display + '.json',
        { redirect: 'error', signal: AbortSignal.timeout(3500) },
      )
      if (!timing.ok) return res.status(503).end()
      const { count, age, interval, score, clock } = await timing.json()
      return res.json({ count, age, interval, score, clock })
    }
    const file = await get('games/' + storage + '.json', {
      access: 'private',
      useCache: false,
    })
    if (!file) return res.status(404).json({ error: 'No game' })
    const game = await new Response(file.stream).json()
    const now = Date.now()
    if (format === 'json')
      return res.json({ game, now, version: file.blob.etag, displayCode: display })
    const board = frame(game, now)
    if (format === 'panel') {
      res.setHeader('X-Board-Score', board.teams.map((t) => t.score).join('-'))
      res.setHeader('X-Board-Clock', board.top + ' ' + board.center)
      res.setHeader('Content-Type', 'image/png')
      return res.send(panel(board))
    }
    return res.json(board)
  } catch (error) {
    if (error instanceof BlobPreconditionFailedError)
      return res.status(409).end()
    console.error('Game storage error', error.name)
    return res.status(503).json({ error: 'Try again' })
  }
}
