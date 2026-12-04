// Offline pairing ke liye: WebRTC ki "connection info" ko chhote text mein badalta hai (QR mein fit ho jaye).
const PREFIX = 'DS1'

export class SignalError extends Error {
  constructor(code) { super(code); this.name = 'SignalError'; this.code = code }
}

const toB64 = (bytes) => {
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
const fromB64 = (str) => {
  let s = str.replace(/-/g, '+').replace(/_/g, '/')
  while (s.length % 4) s += '='
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
}

async function pipe(bytes, stream) {
  const w = stream.writable.getWriter()
  w.write(bytes).catch(() => {})
  w.close().catch(() => {})
  return new Uint8Array(await new Response(stream.readable).arrayBuffer())
}

export async function encodeSignal(obj) {
  const raw = new TextEncoder().encode(JSON.stringify(obj))
  if (typeof CompressionStream !== 'undefined') {
    return PREFIX + 'Z' + toB64(await pipe(raw, new CompressionStream('deflate-raw')))
  }
  return PREFIX + 'R' + toB64(raw)
}

export async function decodeSignal(text) {
  const t = String(text || '').replace(/\s+/g, '')
  if (!t.startsWith(PREFIX) || t.length < PREFIX.length + 4) throw new SignalError('BAD')
  const flag = t[PREFIX.length]
  try {
    let bytes = fromB64(t.slice(PREFIX.length + 1))
    if (flag === 'Z') {
      if (typeof DecompressionStream === 'undefined') throw new SignalError('NO_DECOMPRESS')
      bytes = await pipe(bytes, new DecompressionStream('deflate-raw'))
    } else if (flag !== 'R') {
      throw new SignalError('BAD')
    }
    const obj = JSON.parse(new TextDecoder().decode(bytes))
    if (!obj || typeof obj.s !== 'string' || !['offer', 'answer'].includes(obj.k)) throw new SignalError('BAD')
    return obj
  } catch (e) {
    throw e instanceof SignalError ? e : new SignalError('BAD')
  }
}
