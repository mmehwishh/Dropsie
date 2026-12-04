import { useState } from 'react'
import { isMuted, setMuted } from '../sound'

export default function SoundToggle() {
  const [muted, setM] = useState(isMuted())
  const toggle = () => { const v = !muted; setMuted(v); setM(v) }
  return (
    <button type="button" className="icon-btn" onClick={toggle} aria-pressed={!muted}
      aria-label={muted ? 'Turn sounds on' : 'Turn sounds off'} title={muted ? 'Sounds are off' : 'Sounds are on'}>
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path d="M5 12h5l7-6v20l-7-6H5z" fill="#FFD966" stroke="#17402F" strokeWidth="2.4" strokeLinejoin="round" />
        {muted ? (
          <path d="m21 12 7 8m0-8-7 8" stroke="#17402F" strokeWidth="2.6" strokeLinecap="round" />
        ) : (
          <>
            <path d="M21 12.5q2.6 3.5 0 7" stroke="#17402F" strokeWidth="2.4" fill="none" strokeLinecap="round" />
            <path d="M24.5 9.5q5 6.5 0 13" stroke="#17402F" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          </>
        )}
      </svg>
    </button>
  )
}
