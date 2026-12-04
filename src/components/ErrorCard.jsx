export default function ErrorCard({ error, onClose, onAction }) {
  if (!error) return null
  const info = error.kind === 'info'
  const actionLabel = error.action === 'retry' ? 'Try again' : error.action === 'offline' ? 'Use Offline mode' : ''

  return (
    <aside className={`alert ${info ? 'alert--info' : 'alert--error'}`} role={info ? 'status' : 'alert'}>
      <button type="button" className="alert__x" onClick={onClose} aria-label="Dismiss message">×</button>
      <h2 className="alert__title">{error.title}</h2>
      <p className="alert__msg">{error.message}</p>
      {error.steps?.length > 0 && (
        <>
          <p className="alert__how">{info ? 'Good to know' : 'What you can do'}</p>
          <ul className="alert__steps">
            {error.steps.map((s) => <li key={s}>{s}</li>)}
          </ul>
        </>
      )}
      {actionLabel && (
        <button type="button" className="btn btn--ink btn--sm" onClick={() => onAction(error.action)}>
          {actionLabel}
        </button>
      )}
    </aside>
  )
}
