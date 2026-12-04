import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

export default function OnlinePair({ myCode, signal, conn, isOnline, onConnect, onRetry, onGoOffline, discovery, onEnableDiscovery }) {
  const [qr, setQr] = useState('')
  const [copied, setCopied] = useState(false)
  const [input, setInput] = useState('')

  const link = myCode ? `${location.origin}${location.pathname}?join=${myCode}` : ''
  const connecting = conn === 'connecting'
  const canDiscover = typeof window !== 'undefined' && window.isSecureContext && !!navigator.mediaDevices?.getUserMedia
  const [denied, setDenied] = useState(false)

  useEffect(() => {
    if (!link) { setQr(''); return }
    QRCode.toDataURL(link, { width: 360, margin: 1, color: { dark: '#17402F', light: '#FFFFFF' } }).then(setQr)
  }, [link])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(myCode)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch { /* clipboard blocked */ }
  }

  if (!isOnline) {
    return (
      <section className="card card--butter card--wide" aria-labelledby="no-net">
        <h2 id="no-net">No internet right now</h2>
        <p className="card__hint">Online mode needs a connection. Offline mode pairs devices over WiFi or a hotspot instead.</p>
        <button type="button" className="btn btn--ink" onClick={onGoOffline}>Switch to Offline mode</button>
      </section>
    )
  }

  return (
    <>
    <div className="pair">
      <section className="card card--pink" aria-labelledby="mine">
        <h2 id="mine">My code</h2>
        <p className="card__hint">On the other device, scan this QR with the camera or type the code.</p>

        <div className="qr">
          {qr ? <img src={qr} alt={`QR code that joins code ${myCode}`} width="180" height="180" /> : <div className="qr__wait" />}
        </div>

        {signal === 'failed' ? (
          <button type="button" className="btn btn--ink" onClick={onRetry}>Try again</button>
        ) : (
          <>
            <div className="code" aria-label={myCode ? `Code ${myCode.split('').join(' ')}` : 'Getting your code'}>
              {(myCode || '······').split('').map((d, i) => <span key={i}>{d}</span>)}
            </div>
            <button type="button" className="btn btn--butter" onClick={copy} disabled={!myCode}>
              {copied ? 'Copied!' : 'Copy code'}
            </button>
          </>
        )}
      </section>

      <section className="card card--lilac" aria-labelledby="theirs">
        <h2 id="theirs">Enter a code</h2>
        <p className="card__hint">Type the 6-digit code shown on the other device.</p>

        <form className="join" onSubmit={(e) => { e.preventDefault(); onConnect(input) }}>
          <label className="sr-only" htmlFor="code-input">6-digit code</label>
          <input
            id="code-input"
            className="join__input"
            inputMode="numeric"
            autoComplete="off"
            maxLength={6}
            placeholder="000000"
            value={input}
            onChange={(e) => setInput(e.target.value.replace(/\D/g, ''))}
          />
          <button type="submit" className="btn btn--ink" disabled={connecting || signal !== 'ready' || input.length !== 6}>
            {connecting ? 'Connecting…' : 'Connect'}
          </button>
        </form>
      </section>
    </div>

      {canDiscover && (
        <section className="card card--butter card--wide" style={{ marginTop: 28 }} aria-labelledby="disc">
          <h2 id="disc">{discovery ? 'Ready to pair' : 'Faster pairing'}</h2>
          <p className="card__hint">
            {discovery
              ? 'Allowed. This device can now be found on your WiFi. Nothing is recorded.'
              : denied
                ? 'No problem. If pairing fails on WiFi, allow the mic here, or use the Offline tab.'
                : 'Do this on both devices, then connect. It only lets them find each other on your WiFi. Nothing is recorded.'}
          </p>
          {!discovery && (
            <button type="button" className="btn btn--ink" onClick={async () => setDenied(!(await onEnableDiscovery()))}>
              Allow device discovery
            </button>
          )}
        </section>
      )}

    </>
  )
}