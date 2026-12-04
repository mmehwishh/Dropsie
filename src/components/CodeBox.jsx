import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

// Offline code ko QR + text dono mein dikhata hai.
export default function CodeBox({ code, qrLabel }) {
  const [qr, setQr] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    QRCode.toDataURL(code, { errorCorrectionLevel: 'L', width: 640, margin: 2, color: { dark: '#17402F', light: '#FFFFFF' } }).then(setQr)
  }, [code])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch { /* clipboard blocked */ }
  }

  return (
    <div className="codebox">
      <div className="qr qr--big">{qr ? <img src={qr} alt={qrLabel} /> : <div className="qr__wait" />}</div>
      <details className="textcode">
        <summary>Can't scan? Use the text code</summary>
        <textarea readOnly value={code} rows={4} aria-label="Text version of the code" onFocus={(e) => e.target.select()} />
        <button type="button" className="btn btn--butter btn--sm" onClick={copy}>{copied ? 'Copied!' : 'Copy text code'}</button>
      </details>
    </div>
  )
}
