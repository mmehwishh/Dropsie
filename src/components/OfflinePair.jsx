import { useEffect, useRef, useState } from 'react'
import CodeBox from './CodeBox'
import ScanBox from './ScanBox'
import { primeCamera } from '../camera'

function Step({ n, title, children }) {
  return (
    <section className="stepcard">
      <h3><span className="badge">{n}</span>{title}</h3>
      {children}
    </section>
  )
}

export default function OfflinePair({ active, conn, onStart, onJoin, onFinish, onRaise, onCancel }) {
  const [role, setRole] = useState(null) // 'host' | 'guest'
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const prev = useRef('idle')

  // Connection toot/reset ho jaye to wapas shuru
  useEffect(() => {
    if (prev.current !== 'idle' && conn === 'idle') { setRole(null); setCode('') }
    prev.current = conn
  }, [conn])

  const startHost = async () => {
    setRole('host'); setBusy(true)
    await primeCamera()
    const c = await onStart()
    setBusy(false)
    if (c) setCode(c); else setRole(null)
  }

  const joinWith = async (text) => {
    setBusy(true)
    const ans = await onJoin(text)
    setBusy(false)
    if (ans) setCode(ans)
  }

  const startOver = () => { onCancel(); setRole(null); setCode('') }

  return (
    <div className="offline">
      {!role && (
        <div className="roles">
          <button type="button" className="role role--start" onClick={startHost}>
            <span className="role__title">Start</span>
            <span className="role__sub">I'm the first device. I'll show a QR code.</span>
          </button>
          <button type="button" className="role role--join" onClick={() => setRole('guest')}>
            <span className="role__title">Join</span>
            <span className="role__sub">The other device already shows a QR code.</span>
          </button>
        </div>
      )}

      {role === 'host' && (
        <div className="flow">
          <Step n="1" title="Show this QR to the other device">
            {busy || !code ? <p className="hint">Getting your code ready…</p> : (
              <>
                <p className="hint">On the other device, tap Join and scan this.</p>
                <CodeBox code={code} qrLabel="QR code for the other device to scan" />
              </>
            )}
          </Step>
          {code && (
            <Step n="2" title="Scan the reply from the other device">
              <p className="hint">After it scans your QR, it will show a reply QR. Scan that here.</p>
              <ScanBox active={active} submitLabel="Connect" onCode={onFinish} onError={onRaise} />
            </Step>
          )}
          <button type="button" className="btn btn--sm" onClick={startOver}>Start over</button>
        </div>
      )}

      {role === 'guest' && (
        <div className="flow">
          {!code ? (
            <Step n="1" title="Scan the QR on the first device">
              <p className="hint">On the other device, tap Start. Then scan the QR it shows.</p>
              {busy ? <p className="hint">Reading the code…</p> : (
                <ScanBox active={active} submitLabel="Continue" onCode={joinWith} onError={onRaise} />
              )}
            </Step>
          ) : (
            <Step n="2" title="Show this reply QR to the first device">
              <p className="hint">On the first device, scan this. You'll be connected in a moment.</p>
              <CodeBox code={code} qrLabel="Reply QR code for the first device to scan" />
            </Step>
          )}
          <button type="button" className="btn btn--sm" onClick={startOver}>Start over</button>
        </div>
      )}
      <details className="guide" open={!role}>
        <summary>How Offline mode works</summary>
        <div className="guide__body">
          <p className="guide__lead">No internet needed. You only need both devices on the same network.</p>
          <p className="guide__h">Before you start</p>
          <ul className="ticks">
            <li>Put both devices on the same WiFi. No WiFi? Turn on a phone's hotspot and connect the other device to it. It does not need internet.</li>
            <li>Open Dropsie once with internet and tap Install, so it opens without a connection later.</li>
          </ul>
          <p className="guide__h">Then pair in three steps</p>
          <ol className="steps">
            <li><b>Device 1</b> taps <b>Start</b>. A QR code appears.</li>
            <li><b>Device 2</b> taps <b>Join</b> and scans that QR. It then shows a reply QR.</li>
            <li><b>Device 1</b> scans the reply QR. You're connected!</li>
          </ol>
          <p className="guide__h">Not working?</p>
          <ul className="ticks">
            <li>Guest or public WiFi often stops devices seeing each other. A phone hotspot usually works.</li>
            <li>Turn off VPNs and keep both screens awake.</li>
            <li>Camera blocked? Open "Can't scan?" and copy and paste the text code instead.</li>
          </ul>
        </div>
      </details>

    </div>
  )
}
