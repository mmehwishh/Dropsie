import { useEffect, useRef } from 'react'
import jsQR from 'jsqr'

// Camera se QR padhta hai. Video kahin upload ya save nahi hota.
export default function QrScanner({ active, onResult, onError }) {
  const videoRef = useRef(null)
  const cbs = useRef({ onResult, onError })
  cbs.current = { onResult, onError }

  useEffect(() => {
    if (!active) return
    let stream
    let timeout
    let stopped = false
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d', { willReadFrequently: true })

    ;(async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } },
          audio: false,
        })
      } catch (e) {
        cbs.current.onError?.(e)
        return
      }
      if (stopped) { stream.getTracks().forEach((t) => t.stop()); return }
      const v = videoRef.current
      v.srcObject = stream
      await v.play().catch(() => {})

      const tick = () => {
        if (stopped) return
        if (v.readyState >= 2 && v.videoWidth) {
          const scale = Math.min(1, 900 / v.videoWidth)
          canvas.width = Math.round(v.videoWidth * scale)
          canvas.height = Math.round(v.videoHeight * scale)
          ctx.drawImage(v, 0, 0, canvas.width, canvas.height)
          const img = ctx.getImageData(0, 0, canvas.width, canvas.height)
          const hit = jsQR(img.data, img.width, img.height, { inversionAttempts: 'attemptBoth' })
          if (hit?.data) { cbs.current.onResult(hit.data); return }
        }
        timeout = setTimeout(tick, 120)
      }
      tick()
    })()

    return () => {
      stopped = true
      clearTimeout(timeout)
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [active])

  return (
    <div className="scan">
      <video ref={videoRef} playsInline muted aria-label="Camera preview for scanning a QR code" />
      <span className="scan__frame" aria-hidden="true" />
    </div>
  )
}
