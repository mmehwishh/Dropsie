import { useState } from 'react'
import QrScanner from './QrScanner'
import { cameraErrorCode } from '../camera'

// Camera se scan karo, ya text paste karo.
export default function ScanBox({ active, submitLabel, onCode, onError }) {
  const [cam, setCam] = useState(false)
  const [text, setText] = useState('')

  return (
    <div className="scanbox">
      {cam ? (
        <>
          <QrScanner
            active={active && cam}
            onResult={(data) => { setCam(false); onCode(data) }}
            onError={(e) => { setCam(false); onError(cameraErrorCode(e)) }}
          />
          <p className="hint">Point the camera at the QR code and hold steady.</p>
          <button type="button" className="btn btn--butter btn--sm" onClick={() => setCam(false)}>Close camera</button>
        </>
      ) : (
        <button type="button" className="btn btn--ink" onClick={() => setCam(true)}>Scan QR with camera</button>
      )}

      <details className="textcode">
        <summary>Can't scan? Paste the text code</summary>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={4}
          placeholder="Paste the code that starts with DS1…"
          aria-label="Paste the text code"
        />
        <button type="button" className="btn btn--butter btn--sm" disabled={!text.trim()} onClick={() => onCode(text)}>
          {submitLabel}
        </button>
      </details>
    </div>
  )
}
