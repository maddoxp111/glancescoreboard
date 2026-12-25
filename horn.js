// A short, locally generated two-tone arena horn played as media for AirPlay.
function wav() {
  const rate = 22050,
    size = rate * 2
  const data = new DataView(new ArrayBuffer(44 + size))
  function word(i, s) {
    for (const c of s) data.setUint8(i++, c.charCodeAt(0))
  }
  function n(i, v) {
    data.setUint32(i, v, true)
  }
  word(0, 'RIFF')
  n(4, size + 36)
  word(8, 'WAVEfmt ')
  n(16, 16)
  n(20, 65537)
  n(24, rate)
  n(28, rate * 2)
  n(32, 1048578)
  word(36, 'data')
  n(40, size)
  for (let i = 0; i < rate; i++) {
    const t = i / rate
    const tone = (hz) => Math.tanh(4 * Math.sin(2 * Math.PI * hz * t))
    const gain = Math.max(0, Math.min(1, (t - 0.035) * 80, (1 - t) * 12))
    data.setInt16(44 + i * 2, 9000 * gain * (tone(160) + tone(203)), true)
  }
  return URL.createObjectURL(new Blob([data], { type: 'audio/wav' }))
}
const player = new Audio(wav())
player.setAttribute('x-webkit-airplay', 'allow')
export function prime() {
  if (!player.paused) return
  player.play().catch(() => {})
  player.pause()
  player.currentTime = 0
}
export function horn(fail) {
  player.currentTime = 0
  player.play().catch(fail)
}
export const airplay = player.webkitShowPlaybackTargetPicker?.bind(player)
