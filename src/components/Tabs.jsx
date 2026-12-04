const Cloud = () => (
  <svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M9 24a6 6 0 0 1-.6-12A8 8 0 0 1 24 10.5 6.5 6.5 0 0 1 23 24Z" fill="#fff" stroke="#17402F" strokeWidth="2.4" strokeLinejoin="round" />
    <circle cx="13" cy="18" r="1.3" fill="#17402F" /><circle cx="19" cy="18" r="1.3" fill="#17402F" />
    <path d="M14 21q2 1.6 4 0" stroke="#17402F" strokeWidth="1.8" fill="none" strokeLinecap="round" />
  </svg>
)
const Plane = () => (
  <svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M4 15.5 28 5l-6 22-6.5-7.5L10 23l1-6.5Z" fill="#fff" stroke="#17402F" strokeWidth="2.4" strokeLinejoin="round" />
    <path d="m11 16.5 17-11.5" stroke="#17402F" strokeWidth="2" strokeLinecap="round" />
  </svg>
)

export default function Tabs({ tab, onChange }) {
  return (
    <div className="tabs" role="tablist" aria-label="Connection mode">
      <button type="button" role="tab" id="tab-online" aria-selected={tab === 'online'} aria-controls="panel-online"
        className="tab tab--online" onClick={() => onChange('online')}>
        <Cloud /> Online
      </button>
      <button type="button" role="tab" id="tab-offline" aria-selected={tab === 'offline'} aria-controls="panel-offline"
        className="tab tab--offline" onClick={() => onChange('offline')}>
        <Plane /> Offline
      </button>
    </div>
  )
}
