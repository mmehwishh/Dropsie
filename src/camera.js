// Offline mode mein pehle camera ki permission leke chhod dete hain. Isse browser local IP chhupata nahi,
// jisse same-WiFi pe connection zyada reliably banta hai. Kuch record nahi hota.
export async function primeCamera() {
  try {
    if (!navigator.mediaDevices?.getUserMedia) return
    const s = await navigator.mediaDevices.getUserMedia({ video: true })
    s.getTracks().forEach((t) => t.stop())
  } catch { /* camera nahi bhi ho to chalega */ }
}

export function cameraErrorCode(e) {
  if (!navigator.mediaDevices?.getUserMedia) return 'CAMERA_INSECURE'
  const n = e?.name
  if (n === 'NotAllowedError' || n === 'SecurityError') return 'CAMERA_DENIED'
  if (n === 'NotFoundError' || n === 'OverconstrainedError') return 'CAMERA_NONE'
  return 'CAMERA_FAILED'
}
