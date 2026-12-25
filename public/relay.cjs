#!/usr/bin/env node
// Run with Node 22+ on the same network as your Glance Studio.
const http = require('node:http')
const os = require('node:os')
const rl = require('node:readline').createInterface({
  input: process.stdin,
  output: process.stdout,
})
function start(raw) {
  rl.close()
  const code = raw.trim()
  if (!/^[a-f0-9]{16}$/.test(code))
    return console.error('Use the 16-character code in Display.')
  const url =
    'https://glancescoreboard.vercel.app/api/game?format=panel&code=' + code
  const server = http.createServer(async (req, res) => {
    if (req.method !== 'GET' || req.url !== '/board.png')
      return res.writeHead(404).end()
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(5000) })
      if (
        !response.ok ||
        !response.headers.get('content-type')?.startsWith('image/png')
      )
        throw Error('Check code and connection')
      const data = Buffer.from(await response.arrayBuffer())
      res
        .writeHead(200, {
          'Content-Type': 'image/png',
          'Content-Length': data.length,
          'Cache-Control': 'no-store',
        })
        .end(data)
    } catch (e) {
      console.error(e.message)
      res.writeHead(502).end()
    }
  })
  const ips = Object.values(os.networkInterfaces())
    .flat()
    .filter(
      (x) =>
        x.family === 'IPv4' &&
        !x.internal &&
        /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(x.address),
    )
  if (!ips.length) return console.error('Join your home Wi-Fi, then retry.')
  server.listen(8787, ips[0].address, () =>
    console.log(
      'Private Apps URL: http://' +
        ips[0].address +
        ':8787/board.png\nLeave this window open during play. Press Ctrl+C to stop.',
    ),
  )
}
if (process.argv[2]) start(process.argv[2])
else rl.question('Display code: ', start)
