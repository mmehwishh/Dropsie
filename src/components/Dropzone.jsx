import { useRef, useState } from 'react'

export default function Dropzone({ onFiles }) {
  const [over, setOver] = useState(false)
  const input = useRef(null)
  const pick = (files) => { if (files && files.length) onFiles(files) }

  return (
    <div
      className={`drop ${over ? 'drop--over' : ''}`}
      onDragOver={(e) => { e.preventDefault(); setOver(true) }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); pick(e.dataTransfer.files) }}
    >
      <input ref={input} type="file" multiple hidden onChange={(e) => { pick(e.target.files); e.target.value = '' }} />
      <p className="drop__title">Drop files here</p>
      <p className="drop__sub">or pick them from this device. You can send several at once.</p>
      <button type="button" className="btn btn--ink" onClick={() => input.current?.click()}>Choose files</button>
    </div>
  )
}
