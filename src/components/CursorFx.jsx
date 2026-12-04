import { useEffect } from 'react'
import { play } from '../sound'

const CLICKABLE = 'button:not(:disabled), a[href], summary, [role="tab"], label[for]'

// Click pe chhote sparkles + click sound.
export default function CursorFx() {
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const onDown = (e) => {
      if (e.target.closest?.(CLICKABLE)) play('click')
      if (reduce) return
      const colors = ['#FF4F9A', '#FFD966', '#C9B6FF', '#FF7A2F', '#8FE3B0']
      for (let i = 0; i < 7; i++) {
        const s = document.createElement('span')
        s.className = 'spark'
        const a = (Math.PI * 2 * i) / 7 + Math.random() * 0.6
        const d = 26 + Math.random() * 22
        s.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px;background:${colors[i % colors.length]}`
        document.body.appendChild(s)
        setTimeout(() => s.remove(), 650)
      }
    }
    window.addEventListener('pointerdown', onDown)
    return () => window.removeEventListener('pointerdown', onDown)
  }, [])
  return null
}
