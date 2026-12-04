// Chhote cute sounds, bina kisi audio file ke (Web Audio se bante hain).
let ctx = null
let muted = false
try { muted = localStorage.getItem('dropsie-muted') === '1' } catch { /* ignore */ }

function getCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return null
    ctx = new AC()
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  return ctx
}

function tone({ f, to, t = 0, d = 0.15, type = 'sine', v = 0.16 }) {
  const c = getCtx()
  if (!c) return
  const s = c.currentTime + t
  const o = c.createOscillator()
  const g = c.createGain()
  o.type = type
  o.frequency.setValueAtTime(f, s)
  if (to) o.frequency.exponentialRampToValueAtTime(to, s + d)
  g.gain.setValueAtTime(0.0001, s)
  g.gain.exponentialRampToValueAtTime(v, s + 0.015)
  g.gain.exponentialRampToValueAtTime(0.0001, s + d)
  o.connect(g).connect(c.destination)
  o.start(s)
  o.stop(s + d + 0.05)
}

const arp = (notes, step, d, type = 'triangle', v = 0.14) =>
  notes.forEach((f, i) => tone({ f, t: i * step, d, type, v }))

const SOUNDS = {
  click: () => tone({ f: 520, to: 900, d: 0.09, type: 'triangle', v: 0.12 }),
  tab: () => arp([660, 880], 0.06, 0.1, 'triangle', 0.1),
  connect: () => arp([523, 659, 784, 1047], 0.09, 0.3),
  sent: () => {
    tone({ f: 280, to: 1500, d: 0.22, type: 'sine', v: 0.1 })
    tone({ f: 1568, t: 0.2, d: 0.32, type: 'triangle', v: 0.12 })
  },
  received: () => arp([659, 784, 988, 1319], 0.08, 0.26, 'triangle', 0.13),
  error: () => {
    tone({ f: 330, d: 0.16, type: 'square', v: 0.05 })
    tone({ f: 247, t: 0.14, d: 0.26, type: 'square', v: 0.05 })
  },
  disconnect: () => arp([659, 494, 392], 0.1, 0.22),
}

export function play(name) {
  if (muted) return
  try { SOUNDS[name]?.() } catch { /* audio blocked: koi baat nahi */ }
}
export const isMuted = () => muted
export function setMuted(v) {
  muted = v
  try { localStorage.setItem('dropsie-muted', v ? '1' : '0') } catch { /* ignore */ }
  if (!v) play('click')
}
