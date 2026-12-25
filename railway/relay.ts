// A read-only endpoint for Glance Private Apps. Railway TCP forwards to 8080.
// Never forward credentials or accept arbitrary upstream URLs.
Bun.serve({
  port: 8080,
  hostname: '0.0.0.0',
  async fetch(req) {
    const path = new URL(req.url).pathname
    const code = path.match(/^\/([a-f0-9]{16})\.png$/)?.[1]
    if (!code || !['GET', 'HEAD'].includes(req.method)) {
      return new Response(null, { status: 404 })
    }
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
