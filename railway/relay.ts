// A read-only endpoint for Glance Private Apps. Railway TCP forwards to 8080.
// Never forward credentials or accept arbitrary upstream URLs.
// Track successful requests only, without device IDs or client addresses.
// Keep the last minute in memory so the controller can check actual fetch timing.
const samples = new Map<string, number[]>()
function recent(code: string, now: number) {
  return (samples.get(code) || []).filter(t => now - t < 60000)
}
function record(code: string, now: number) {
  const times = recent(code, now)
  samples.delete(code)
  if (samples.size >= 1000) samples.delete(samples.keys().next().value!)
  samples.set(code, [...times, now].sort((a,b) => a-b).slice(-9))
}

Bun.serve({
  port: 8080,
  hostname: '0.0.0.0',
  async fetch(req) {
    const path = new URL(req.url).pathname
    const check = path.match(/^\/([a-f0-9]{16})\.json$/)?.[1]
    if (check && req.method === 'GET') {
      const now = Date.now()
      const times = recent(check, now)
      const count = times.length
      const last = times[count - 1]
      return Response.json({
        count,
        age: count ? now - last : null,
        interval: count > 1 ? Math.round((last - times[0]) / (count - 1)) : null,
      }, { headers: { 'Cache-Control': 'no-store' } })
    }
    const code = path.match(/^\/([a-f0-9]{16})\.png$/)?.[1]
    if (!code || !['GET', 'HEAD'].includes(req.method)) {
      return new Response(null, { status: 404 })
    }
    const requested = Date.now()
    try {
      const upstream = await fetch(
        'https://glancescoreboard.vercel.app/api/game?format=panel&code=' + code,
        { signal: AbortSignal.timeout(5000), redirect: 'error' },
      )
      if (upstream.status === 404) return new Response(null, { status: 404 })
      if (!upstream.ok || !upstream.headers.get('content-type')?.startsWith('image/png')) {
        return new Response(null, { status: 502 })
      }
      const bytes = await upstream.arrayBuffer()
      if (req.method === 'GET') record(code, requested)
      return new Response(bytes, {
        headers: {
          'Content-Type': 'image/png',
          'Content-Length': String(bytes.byteLength),
          'Cache-Control': 'no-store',
        },
      })
    } catch {
      return new Response(null, { status: 503 })
    }
  },
})
