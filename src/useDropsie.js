import { useCallback, useEffect, useRef, useState } from 'react'
import mqtt from 'mqtt'
import { makeError } from './errors'
import { play } from './sound'
import { encodeSignal, decodeSignal } from './signalCodec'

/*
  Do raaste, ek hi transfer engine:
  - ONLINE : public MQTT brokers "hum yahan hain" batate hain, phir WebRTC seedha link banata hai.
  - OFFLINE: koi server nahi. QR / text se connection info haath se exchange hoti hai.
  File hamesha WebRTC data channel se seedha jaati hai (encrypted, device to device).
*/

const env = import.meta.env
const BROKERS = (
  env.VITE_MQTT_URLS ||
  [
    'wss://broker.emqx.io:8084/mqtt',
    'wss://broker.hivemq.com:8884/mqtt',
    'wss://test.mosquitto.org:8081',
    'wss://mqtt.eclipseprojects.io/mqtt',
  ].join(',')
)
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)

const TOPIC = 'dropsie/v1/'
const CHUNK = 16 * 1024
const HIGH_WATER = 1024 * 1024
const MAX_FILE = 2 * 1024 * 1024 * 1024
const IDLE_WARN = 9 * 60 * 1000
const IDLE_END = 10 * 60 * 1000

const iceServers = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:global.stun.twilio.com:3478' },
]
// TURN relay: jab dono devices ke beech seedha raasta na bane (alag networks, university WiFi, mobile data)
// tab data is relay se guzarta hai. Apna TURN .env mein ho to wo use hota hai, warna free public fallback.
const ownTurnUrls = (env.VITE_TURN_URL || '').split(',').map((s) => s.trim()).filter(Boolean)
if (ownTurnUrls.length && env.VITE_TURN_USER && env.VITE_TURN_PASS) {
  iceServers.push({ urls: ownTurnUrls, username: env.VITE_TURN_USER, credential: env.VITE_TURN_PASS })
} else {
  if (ownTurnUrls.length) console.warn('[Dropsie] VITE_TURN_URL set hai magar USER/PASS khali hain, TURN ignore kiya. Public fallback use ho raha hai.')
  iceServers.push({
    urls: [
      'turn:openrelay.metered.ca:80',
      'turn:openrelay.metered.ca:443',
      'turn:openrelay.metered.ca:443?transport=tcp',
      'turns:openrelay.metered.ca:443?transport=tcp',
    ],
    username: 'openrelayproject',
    credential: 'openrelayproject',
  })
}

const makeCode = () => String(Math.floor(100000 + Math.random() * 900000))
const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const noop = () => {}

function openBroker(url) {
  return new Promise((resolve, reject) => {
    const c = mqtt.connect(url, {
      clientId: 'dropsie-' + uid(),
      clean: true,
      connectTimeout: 7000,
      reconnectPeriod: 0,
      keepalive: 30,
    })
    c.on('error', noop)
    const cleanup = () => {
      c.removeListener('connect', ok)
      c.removeListener('close', fail)
      c.removeListener('error', fail)
    }
    const ok = () => { cleanup(); resolve(c) }
    const fail = (e) => {
      cleanup()
      try { c.end(true) } catch { /* ignore */ }
      reject(e instanceof Error ? e : new Error('broker closed'))
    }
    c.on('connect', ok)
    c.on('close', fail)
    c.on('error', fail)
  })
}

function waitIce(pc) {
  return new Promise((resolve) => {
    if (pc.iceGatheringState === 'complete') return resolve()
    const t = setTimeout(resolve, 5000)
    pc.addEventListener('icegatheringstatechange', () => {
      if (pc.iceGatheringState === 'complete') { clearTimeout(t); resolve() }
    })
  })
}

export function useDropsie({ onlineActive }) {
  const [signal, setSignal] = useState('off') // off | starting | ready | failed  (online broker)
  const [conn, setConn] = useState('idle') // idle | connecting | connected
  const [mode, setMode] = useState('') // online | offline (current link)
  const [myCode, setMyCode] = useState('')
  const [peerLabel, setPeerLabel] = useState('')
  const [error, setError] = useState(null)
  const [transfers, setTransfers] = useState([])
  const [isOnline, setIsOnline] = useState(() => navigator.onLine)
  const [idleWarn, setIdleWarn] = useState(false)
  const [attempt, setAttempt] = useState(0)

  const clientsRef = useRef([])
  const seen = useRef(new Set())
  const myCodeRef = useRef('')
  const pcRef = useRef(null)
  const dcRef = useRef(null)
  const remoteRef = useRef('')
  const pendingIce = useRef([])
  const incoming = useRef(null)
  const timer = useRef(null)
  const helloTimer = useRef(null)
  const queue = useRef(Promise.resolve())
  const lastActive = useRef(Date.now())
  const idleWarnRef = useRef(false)
  const wake = useRef(null)
  const leaving = useRef(false)
  const mediaRef = useRef(null)
  const mediaPending = useRef(null)
  const mediaDenied = useRef(false)
  const [discovery, setDiscovery] = useState(false)

  const busy = transfers.some((t) => !t.done && !t.failed)

  const patch = useCallback(
    (id, p) => setTransfers((l) => l.map((t) => (t.id === id ? { ...t, ...p } : t))),
    [],
  )

  const raise = useCallback((code, ctx) => {
    const e = makeError(code, ctx)
    setError(e)
    play(e.kind === 'info' ? 'disconnect' : 'error')
  }, [])
  const clearError = useCallback(() => setError(null), [])

  const touch = useCallback(() => {
    lastActive.current = Date.now()
    if (idleWarnRef.current) { idleWarnRef.current = false; setIdleWarn(false) }
  }, [])

  // ---------- screen awake (phones lock hone pe transfer toot jata hai) ----------
  const lockScreen = useCallback(async () => {
    try {
      if ('wakeLock' in navigator && !wake.current) {
        wake.current = await navigator.wakeLock.request('screen')
        wake.current.addEventListener?.('release', () => { wake.current = null })
      }
    } catch { /* support nahi to koi baat nahi */ }
  }, [])
  const unlockScreen = useCallback(() => {
    try { wake.current?.release() } catch { /* ignore */ }
    wake.current = null
  }, [])

  // ---------- local IP unmask ----------
  // Browser mic/camera permission milne par apna asli local IP dikhata hai (warna "xxxx.local" naam,
  // jo kai networks pe doosra device resolve nahi kar pata). Hum stream sirf connect hone tak rakhte hain.
  const releaseMedia = useCallback(() => {
    try { mediaRef.current?.getTracks().forEach((t) => t.stop()) } catch { /* ignore */ }
    mediaRef.current = null
    setDiscovery(false)
  }, [])

  const enableDiscovery = useCallback((force = false) => {
    if (mediaRef.current) return Promise.resolve(true)
    if (mediaPending.current) return mediaPending.current // ek hi prompt, sab calls ke liye
    if (!force && mediaDenied.current) return Promise.resolve(false)
    const md = navigator.mediaDevices
    if (!window.isSecureContext || !md?.getUserMedia) return Promise.resolve(false)
    const run = (async () => {
      for (const constraints of [{ audio: true }, { video: true }]) {
        try {
          mediaRef.current = await md.getUserMedia(constraints)
          mediaDenied.current = false
          setDiscovery(true)
          return true
        } catch (e) {
          console.info('[Dropsie] discovery permission:', constraints.audio ? 'mic' : 'camera', e?.name)
          if (e?.name === 'NotAllowedError') { mediaDenied.current = true; return false } // user ne mana kiya
        }
      }
      return false
    })().finally(() => { mediaPending.current = null })
    mediaPending.current = run
    return run
  }, [])

  // ---------- low level ----------
  const publish = useCallback((to, msg) => {
    // sab connected brokers pe bhejo: dusra device kisi bhi common broker pe sun lega
    const payload = JSON.stringify({ from: myCodeRef.current, mid: uid(), ...msg })
    for (const c of clientsRef.current) {
      if (c.connected) c.publish(TOPIC + to + '/in', payload, { qos: 0 })
    }
  }, [])

  const closePC = useCallback(() => {
    const dc = dcRef.current
    const pc = pcRef.current
    dcRef.current = null
    pcRef.current = null
    remoteRef.current = ''
    pendingIce.current = []
    try { dc?.close() } catch { /* ignore */ }
    try { pc?.close() } catch { /* ignore */ }
  }, [])

  const reset = useCallback(
    (err = null) => {
      clearTimeout(timer.current)
      clearTimeout(helloTimer.current)
      closePC()
      incoming.current = null
      queue.current = Promise.resolve()
      unlockScreen()
      setTransfers((l) => l.map((t) => (t.done || t.failed ? t : { ...t, failed: true })))
      setPeerLabel('')
      setConn('idle')
      setMode('')
      idleWarnRef.current = false
      setIdleWarn(false)
      if (err) {
        setError(err)
        play(err.kind === 'info' ? 'disconnect' : 'error')
      } else {
        setError(null)
      }
    },
    [closePC, unlockScreen],
  )

  const armTimeout = useCallback(
    (errCode, ms) => {
      clearTimeout(timer.current)
      timer.current = setTimeout(() => {
        if (dcRef.current?.readyState === 'open') return
        reset(makeError(errCode))
      }, ms)
    },
    [reset],
  )

  // ---------- receive ----------
  const sendJSON = useCallback((obj) => {
    try { dcRef.current?.send(JSON.stringify(obj)) } catch { /* ignore */ }
  }, [])

  const handleData = useCallback(
    (data) => {
      touch()
      if (typeof data === 'string') {
        let d
        try { d = JSON.parse(data) } catch { return }

        if (d.t === 'meta') {
          const { id, name, size, mime } = d
          const empty = size === 0
          setTransfers((l) => [
            {
              id, name, size, mime,
              dir: 'recv', got: 0, done: empty, failed: false,
              url: empty ? URL.createObjectURL(new Blob([], { type: mime })) : '',
            },
            ...l,
          ])
          incoming.current = empty ? null : { id, parts: [], got: 0, size, mime, lastPct: -1 }
          if (empty) { sendJSON({ t: 'ack', id }); play('received') }
        } else if (d.t === 'ack') {
          patch(d.id, { done: true })
          play('sent')
        } else if (d.t === 'bye') {
          reset(makeError('PEER_LEFT'))
        }
        return
      }

      const inc = incoming.current
      if (!inc) return
      inc.parts.push(data)
      inc.got += data.byteLength
      if (inc.got >= inc.size) {
        const url = URL.createObjectURL(new Blob(inc.parts, { type: inc.mime }))
        incoming.current = null
        patch(inc.id, { got: inc.size, done: true, url })
        sendJSON({ t: 'ack', id: inc.id }) // sender ko pakki khabar: file pahunch gayi
        play('received')
      } else {
        const pct = Math.floor((inc.got / inc.size) * 100)
        if (pct !== inc.lastPct) {
          inc.lastPct = pct
          patch(inc.id, { got: inc.got })
        }
      }
    },
    [patch, reset, sendJSON, touch],
  )

  // ---------- webrtc ----------
  const setupDC = useCallback(
    (dc, label) => {
      dc.binaryType = 'arraybuffer'
      dc.bufferedAmountLowThreshold = 256 * 1024
      let opened = false
      dc.onopen = () => {
        opened = true
        clearTimeout(timer.current)
        clearTimeout(helloTimer.current)
        setError(null)
        setPeerLabel(label)
        setConn('connected')
        touch()
        lockScreen()
        releaseMedia()
        play('connect')
      }
      dc.onmessage = (e) => handleData(e.data)
      dc.onclose = () => {
        if (dcRef.current !== dc || leaving.current) return // humne khud band kiya
        reset(opened ? makeError('CONNECTION_LOST') : null)
      }
    },
    [handleData, lockScreen, releaseMedia, reset, touch],
  )

  const createPC = useCallback(
    (remote, { offline = false } = {}) => {
      closePC()
      const pc = new RTCPeerConnection({ iceServers: offline ? [] : iceServers })
      pcRef.current = pc
      remoteRef.current = remote
      pendingIce.current = []
      if (!offline) {
        pc.onicecandidate = (e) => {
          if (e.candidate) {
            console.info('[Dropsie] ICE candidate:', e.candidate.type, e.candidate.protocol, e.candidate.address || '')
            publish(remote, { type: 'ice', candidate: e.candidate.toJSON() })
          }
        }
        pc.onicecandidateerror = (e) => console.warn('[Dropsie] ICE error:', e.url, e.errorCode, e.errorText)
      }
      pc.oniceconnectionstatechange = () => console.info('[Dropsie] ICE state:', pc.iceConnectionState)
      pc.onconnectionstatechange = () => {
        if (pcRef.current !== pc) return
        console.info('[Dropsie] connection state:', pc.connectionState)
        if (pc.connectionState === 'failed') {
          pc.getStats().then((st) => {
            st.forEach((r) => {
              if (r.type === 'candidate-pair') console.info('[Dropsie] pair:', r.state, 'nominated=' + r.nominated, r.localCandidateId, '->', r.remoteCandidateId)
              if (r.type === 'remote-candidate') console.info('[Dropsie] remote cand:', r.id, r.candidateType, r.protocol, r.address || r.ip)
              if (r.type === 'local-candidate') console.info('[Dropsie] local cand:', r.id, r.candidateType, r.protocol, r.address || r.ip)
            })
          }).catch(noop)
        }
        if (pc.connectionState === 'failed') reset(makeError(offline ? 'OFFLINE_LINK_FAILED' : 'LINK_FAILED'))
      }
      return pc
    },
    [closePC, publish, reset],
  )

  const flushIce = useCallback(async () => {
    const pc = pcRef.current
    if (!pc) return
    const list = pendingIce.current
    pendingIce.current = []
    for (const c of list) {
      try { await pc.addIceCandidate(c) } catch { /* ignore */ }
    }
  }, [])

  // ---------- ONLINE signaling ----------
  const onSignal = useCallback(
    async (payload) => {
      let m
      try { m = JSON.parse(payload.toString()) } catch { return }
      if (!m || !m.from || m.from === myCodeRef.current) return
      if (m.mid) { // ek hi message kai brokers se aa sakta hai
        if (seen.current.has(m.mid)) return
        seen.current.add(m.mid)
        if (seen.current.size > 500) seen.current = new Set()
      }
      console.info('[Dropsie] signal in:', m.type, m.type === 'ice' ? (m.candidate?.candidate || '').split(' ').slice(4, 8).join(' ') : '')

      try {
        if (m.type === 'offer') {
          const busyNow =
            dcRef.current?.readyState === 'open' ||
            (pcRef.current && remoteRef.current && remoteRef.current !== m.from)
          if (busyNow) { publish(m.from, { type: 'busy' }); return }

          publish(m.from, { type: 'hello' })
          await Promise.race([enableDiscovery(), sleep(3000)]) // asli IP ke liye (permission pehle se mili ho to turant)
          const pc = createPC(m.from)
          pc.ondatachannel = (e) => {
            dcRef.current = e.channel
            setupDC(e.channel, `device ${m.from}`)
          }
          setMode('online')
          setConn('connecting')
          armTimeout('CONNECT_TIMEOUT', 25000)
          await pc.setRemoteDescription(m.description)
          await flushIce()
          const answer = await pc.createAnswer()
          await pc.setLocalDescription(answer)
          publish(m.from, { type: 'answer', description: pc.localDescription.toJSON() })
        } else if (m.type === 'hello') {
          if (m.from === remoteRef.current) clearTimeout(helloTimer.current)
        } else if (m.type === 'answer') {
          if (m.from !== remoteRef.current || !pcRef.current) return
          await pcRef.current.setRemoteDescription(m.description)
          await flushIce()
        } else if (m.type === 'ice') {
          if (m.from !== remoteRef.current || !pcRef.current) return
          if (pcRef.current.remoteDescription) pcRef.current.addIceCandidate(m.candidate).catch(noop)
          else pendingIce.current.push(m.candidate)
        } else if (m.type === 'busy') {
          if (m.from === remoteRef.current) reset(makeError('PEER_BUSY'))
        }
      } catch (err) {
        console.error('[Dropsie] signaling error', err)
      }
    },
    [armTimeout, createPC, enableDiscovery, flushIce, publish, reset, setupDC],
  )

  useEffect(() => {
    const on = () => setIsOnline(true)
    const off = () => setIsOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off) }
  }, [])

  const wantBroker = onlineActive && isOnline && conn !== 'connected'

  useEffect(() => {
    if (!wantBroker) { setSignal('off'); return }
    let cancelled = false
    const code = makeCode()
    myCodeRef.current = code
    setMyCode('')
    setSignal('starting')
    const topic = TOPIC + code + '/in'
    const clients = []
    clientsRef.current = clients
    let finished = 0

    const refresh = () => {
      if (cancelled) return
      if (clients.some((c) => c.connected)) { setMyCode(code); setSignal('ready') }
      else setSignal((s) => (s === 'ready' ? 'starting' : s))
    }

    // sab brokers ek saath: koi bhi ek common ho gaya to dono devices mil jayenge
    BROKERS.forEach(async (url) => {
      for (let tries = 0; tries < 3 && !cancelled; tries++) {
        let c = null
        try {
          c = await openBroker(url)
          if (cancelled) { c.end(true); return }
          c.options.reconnectPeriod = 3000
          c.on('message', (_t, p) => onSignal(p))
          c.on('connect', () => { c.subscribe(topic, { qos: 0 }); refresh() }) // reconnect pe dobara subscribe
          c.on('close', refresh)
          await new Promise((res, rej) => c.subscribe(topic, { qos: 0 }, (e) => (e ? rej(e) : res())))
          if (cancelled) { c.end(true); return }
          clients.push(c)
          console.info('[Dropsie] signaling:', url)
          refresh()
          return
        } catch (e) {
          try { c?.end(true) } catch { /* ignore */ }
          console.warn('[Dropsie] broker fail:', url, e?.message)
          await sleep(2000)
        }
      }
      finished++
      if (!cancelled && finished === BROKERS.length && !clients.some((c) => c.connected)) {
        setSignal('failed')
        raise('BROKERS_UNREACHABLE')
      }
    })

    return () => {
      cancelled = true
      clients.forEach((c) => { try { c.end(true) } catch { /* ignore */ } })
      if (clientsRef.current === clients) clientsRef.current = []
      setSignal('off')
    }
  }, [wantBroker, attempt, onSignal, raise])

  // Online tab khulte hi (ya disconnect ke baad) mic permission khud maango; Offline tab pe chhor do
  useEffect(() => {
    if (!onlineActive) { releaseMedia(); return }
    if (conn === 'idle') enableDiscovery()
  }, [onlineActive, conn, enableDiscovery, releaseMedia])

  const connectTo = useCallback(
    async (code) => {
      if (!navigator.onLine) return raise('NO_INTERNET')
      if (!window.RTCPeerConnection) return raise('WEBRTC_UNSUPPORTED')
      if (!/^\d{6}$/.test(code)) return raise('BAD_CODE')
      if (code === myCodeRef.current) return raise('SELF_CODE')
      if (!clientsRef.current.some((c) => c.connected)) return raise('BROKERS_UNREACHABLE')

      setError(null)
      setMode('online')
      setConn('connecting')
      await Promise.race([enableDiscovery(), sleep(12000)]) // QR-join ho ya code type, pehle permission
      try {
        const pc = createPC(code)
        const dc = pc.createDataChannel('dropsie')
        dcRef.current = dc
        setupDC(dc, `device ${code}`)
        const offer = await pc.createOffer()
        await pc.setLocalDescription(offer)
        publish(code, { type: 'offer', description: pc.localDescription.toJSON() })
        clearTimeout(helloTimer.current)
        helloTimer.current = setTimeout(() => reset(makeError('PEER_NOT_FOUND', { code })), 8000)
        armTimeout('CONNECT_TIMEOUT', 25000)
      } catch (e) {
        console.error(e)
        reset(makeError('START_FAILED'))
      }
    },
    [armTimeout, createPC, enableDiscovery, publish, raise, reset, setupDC],
  )

  // ---------- OFFLINE manual pairing ----------
  const offlineStart = useCallback(async () => {
    if (!window.RTCPeerConnection) { raise('WEBRTC_UNSUPPORTED'); return null }
    try {
      setError(null)
      setMode('offline')
      setConn('connecting')
      const pc = createPC('nearby', { offline: true })
      const dc = pc.createDataChannel('dropsie')
      dcRef.current = dc
      setupDC(dc, 'a nearby device')
      await pc.setLocalDescription(await pc.createOffer())
      await waitIce(pc)
      const code = await encodeSignal({ k: 'offer', s: pc.localDescription.sdp })
      armTimeout('OFFLINE_TIMEOUT', 5 * 60 * 1000)
      return code
    } catch (e) {
      console.error(e)
      reset(makeError('START_FAILED'))
      return null
    }
  }, [armTimeout, createPC, raise, reset, setupDC])

  const readSignal = useCallback(
    async (text, expected) => {
      try {
        const msg = await decodeSignal(text)
        if (msg.k !== expected) { raise('OFFLINE_WRONG_CODE', { expected }); return null }
        return msg
      } catch (e) {
        raise(e.code === 'NO_DECOMPRESS' ? 'CODEC_UNSUPPORTED' : 'OFFLINE_BAD_CODE')
        return null
      }
    },
    [raise],
  )

  const offlineJoin = useCallback(
    async (text) => {
      if (!window.RTCPeerConnection) { raise('WEBRTC_UNSUPPORTED'); return null }
      const msg = await readSignal(text, 'offer')
      if (!msg) return null
      try {
        setError(null)
        setMode('offline')
        setConn('connecting')
        const pc = createPC('nearby', { offline: true })
        pc.ondatachannel = (e) => {
          dcRef.current = e.channel
          setupDC(e.channel, 'a nearby device')
        }
        await pc.setRemoteDescription({ type: 'offer', sdp: msg.s })
        await pc.setLocalDescription(await pc.createAnswer())
        await waitIce(pc)
        armTimeout('OFFLINE_TIMEOUT', 3 * 60 * 1000)
        return await encodeSignal({ k: 'answer', s: pc.localDescription.sdp })
      } catch (e) {
        console.error(e)
        reset(makeError('START_FAILED'))
        return null
      }
    },
    [armTimeout, createPC, raise, readSignal, reset, setupDC],
  )

  const offlineFinish = useCallback(
    async (text) => {
      const pc = pcRef.current
      if (!pc || pc.signalingState !== 'have-local-offer') return raise('OFFLINE_NOT_STARTED')
      const msg = await readSignal(text, 'answer')
      if (!msg) return
      try {
        setError(null)
        await pc.setRemoteDescription({ type: 'answer', sdp: msg.s })
        armTimeout('OFFLINE_LINK_FAILED', 20000)
      } catch (e) {
        console.error(e)
        reset(makeError('OFFLINE_BAD_CODE'))
      }
    },
    [armTimeout, raise, readSignal, reset],
  )

  // ---------- actions ----------
  const disconnect = useCallback(() => {
    leaving.current = true // dusri taraf ka close event ab 'error' nahi banega
    sendJSON({ t: 'bye' }) // dusre ko batao ke humne jaan-boojh ke band kiya
    setTimeout(() => { reset(null); leaving.current = false }, 200)
  }, [reset, sendJSON])

  const sendOne = useCallback(
    async (file, id) => {
      const dc = dcRef.current
      if (!dc || dc.readyState !== 'open') return patch(id, { failed: true })
      try {
        dc.send(JSON.stringify({ t: 'meta', id, name: file.name, size: file.size, mime: file.type }))
        let offset = 0
        let lastPct = -1
        while (offset < file.size) {
          if (dc.readyState !== 'open') return patch(id, { failed: true })
          while (dc.bufferedAmount > HIGH_WATER && dc.readyState === 'open') await sleep(10)
          const buf = await file.slice(offset, offset + CHUNK).arrayBuffer()
          dc.send(buf)
          offset += buf.byteLength
          touch()
          const pct = Math.floor((offset / file.size) * 100)
          if (pct !== lastPct) {
            lastPct = pct
            patch(id, { got: offset })
          }
        }
        patch(id, { got: file.size }) // 'done' tab hota hai jab dusri taraf se ack aaye
      } catch {
        patch(id, { failed: true })
      }
    },
    [patch, touch],
  )

  const sendFiles = useCallback(
    (fileList) => {
      if (dcRef.current?.readyState !== 'open') return raise('NOT_CONNECTED')
      touch()
      for (const file of Array.from(fileList)) {
        if (file.size > MAX_FILE) { raise('FILE_TOO_BIG', { name: file.name }); continue }
        const id = uid()
        setTransfers((l) => [
          { id, name: file.name, size: file.size, mime: file.type, dir: 'send', got: 0, done: false, failed: false, url: '' },
          ...l,
        ])
        queue.current = queue.current.then(() => sendOne(file, id))
      }
    },
    [raise, sendOne, touch],
  )

  // ---------- housekeeping ----------
  useEffect(() => {
    if (conn !== 'connected') return
    const id = setInterval(() => {
      const idle = Date.now() - lastActive.current
      if (idle >= IDLE_END) reset(makeError('IDLE_TIMEOUT'))
      else if (idle >= IDLE_WARN && !idleWarnRef.current) { idleWarnRef.current = true; setIdleWarn(true) }
    }, 5000)
    const onVis = () => { if (document.visibilityState === 'visible') lockScreen() }
    document.addEventListener('visibilitychange', onVis)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', onVis) }
  }, [conn, lockScreen, reset])

  useEffect(() => {
    if (!busy) return
    const warn = (e) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [busy])

  useEffect(() => () => { closePC(); unlockScreen(); releaseMedia() }, [closePC, unlockScreen, releaseMedia])

  return {
    discovery, enableDiscovery,
    signal, conn, mode, myCode, peerLabel, error, transfers, isOnline, idleWarn, busy,
    connectTo, disconnect, sendFiles, touch, raise, clearError,
    cancel: () => reset(null),
    offlineStart, offlineJoin, offlineFinish,
    retrySignal: () => { setError(null); setAttempt((a) => a + 1) },
  }
}