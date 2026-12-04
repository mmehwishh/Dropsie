const fmt = (b) => {
  if (b < 1024) return `${b} B`
  const u = ['KB', 'MB', 'GB']
  let i = -1
  do { b /= 1024; i++ } while (b >= 1024 && i < u.length - 1)
  return `${b.toFixed(b < 10 ? 1 : 0)} ${u[i]}`
}
const ext = (name) => (name.includes('.') ? name.split('.').pop().slice(0, 4) : 'file')

export default function TransferList({ items }) {
  if (!items.length) {
    return <p className="empty">Nothing here yet. Send a file, or ask the other device to send you one!</p>
  }

  return (
    <ul className="list">
      {items.map((t) => {
        const pct = t.size ? Math.min(100, Math.round((t.got / t.size) * 100)) : 100
        const sending = t.dir === 'send'
        const waiting = sending && !t.done && !t.failed && t.got >= t.size
        const isImg = t.dir === 'recv' && t.done && t.url && t.mime?.startsWith('image/')
        return (
          <li key={t.id} className={`item item--${t.dir} ${t.failed ? 'item--failed' : ''}`}>
            <div className="thumb" aria-hidden="true">
              {isImg ? <img src={t.url} alt="" /> : <span>{ext(t.name)}</span>}
            </div>

            <div className="item__main">
              <div className="item__name" title={t.name}>{t.name}</div>
              <div className="item__meta">
                <span className="tag">{sending ? 'Sent' : 'Received'}</span>
                {fmt(t.size)}
              </div>
              {t.failed && <div className="item__warn">Didn't finish. The connection closed first, so send it again after pairing.</div>}
              {waiting && <div className="item__hint">Waiting for the other device to confirm…</div>}
              {!t.done && !t.failed && !waiting && (
                <div className="bar" role="progressbar" aria-label={`${sending ? 'Sending' : 'Receiving'} ${t.name}`}
                  aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                  <i style={{ width: `${pct}%` }} />
                </div>
              )}
            </div>

            {t.dir === 'recv' && t.done && (
              <a className="btn btn--butter btn--sm" href={t.url} download={t.name}>Save</a>
            )}
            {sending && t.done && <span className="ok">Delivered</span>}
          </li>
        )
      })}
    </ul>
  )
}
