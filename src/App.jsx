import { useEffect, useRef, useState } from 'react'
import { useDropsie } from './useDropsie'
import { play } from './sound'
import { applyUpdate, usePWA } from './pwa'
import Mascot from './components/Mascot'
import Deco from './components/Deco'
import Tabs from './components/Tabs'
import OnlinePair from './components/OnlinePair'
import OfflinePair from './components/OfflinePair'
import Dropzone from './components/Dropzone'
import TransferList from './components/TransferList'
import ErrorCard from './components/ErrorCard'
import SoundToggle from './components/SoundToggle'
import InstallButton from './components/InstallButton'
import CursorFx from './components/CursorFx'

export default function App() {
  const [tab, setTab] = useState(() => (navigator.onLine ? 'online' : 'offline'))
  const d = useDropsie({ onlineActive: tab === 'online' })
  const { offlineReady, needRefresh } = usePWA()
  const connected = d.conn === 'connected'

  // QR scan se aaya link ?join=123456 -> apne aap connect
  const joinRef = useRef(new URLSearchParams(location.search).get('join'))
  useEffect(() => {
    if (d.signal === 'ready' && joinRef.current) {
      const code = joinRef.current
      joinRef.current = null
      history.replaceState(null, '', location.pathname)
      d.connectTo(code)
    }
  }, [d.signal, d.connectTo]) // eslint-disable-line react-hooks/exhaustive-deps

  const changeTab = (t) => {
    if (t === tab) return
    play('tab')
    d.clearError()
    setTab(t)
  }

  const onAction = (a) => {
    if (a === 'retry') d.retrySignal()
    if (a === 'offline') { d.clearError(); setTab('offline') }
  }

  const finished =
    d.transfers.length > 0 && !d.busy && d.transfers.some((t) => t.done) && d.transfers.every((t) => t.done || t.failed)

  const hardError = d.error?.kind === 'error'
  const mood = hardError ? 'oops' : d.busy || d.conn === 'connecting' ? 'busy' : connected ? 'happy' : 'idle'

  const speech = hardError
    ? 'Oops, something needs a look.'
    : d.busy
      ? 'Zip zap! Your files are flying…'
      : finished
        ? 'Delivered! Send more or disconnect.'
        : connected
          ? "Yay, you're connected! Drop some files."
          : d.conn === 'connecting'
            ? 'Linking up… hang on!'
            : !d.isOnline
              ? 'No internet? No problem. Try Offline mode!'
              : tab === 'offline'
                ? "Let's pair up, no internet needed!"
                : d.signal === 'starting'
                  ? 'Getting things ready…'
                  : 'Share your code or type theirs!'

  return (
    <>
      <Deco />
      <CursorFx />
      <main className="app">
        <div className="topbar">
          <InstallButton />
          <SoundToggle />
        </div>

        <header className="head">
          <h1 className="logo">Dropsie</h1>
          <p className="tagline">Send files between your phone and laptop. Straight from device to device, nothing is uploaded.</p>
        </header>

        <div className="hero">
          <Mascot mood={mood} />
          <p className={`bubble ${hardError ? 'bubble--error' : ''}`} role="status" aria-live="polite">{speech}</p>
        </div>

        <ErrorCard error={d.error} onClose={d.clearError} onAction={onAction} />

        {!connected ? (
          <>
            <Tabs tab={tab} onChange={changeTab} />
            <div id="panel-online" role="tabpanel" aria-labelledby="tab-online" hidden={tab !== 'online'}>
              <OnlinePair
                myCode={d.myCode} signal={d.signal} conn={d.conn} isOnline={d.isOnline}
                onConnect={d.connectTo} onRetry={d.retrySignal} onGoOffline={() => changeTab('offline')}
                discovery={d.discovery} onEnableDiscovery={d.enableDiscovery}
              />
            </div>
            <div id="panel-offline" role="tabpanel" aria-labelledby="tab-offline" hidden={tab !== 'offline'}>
              <OfflinePair
                active={tab === 'offline'} conn={d.conn}
                onStart={d.offlineStart} onJoin={d.offlineJoin} onFinish={d.offlineFinish}
                onRaise={d.raise} onCancel={d.cancel}
              />
            </div>
          </>
        ) : (
          <div className="stage">
            <div className="chip">
              <span className="chip__dot" />
              <span>Connected to <b>{d.peerLabel}</b> <span className="chip__mode">{d.mode}</span></span>
              <button type="button" className="chip__x" onClick={d.disconnect}>Disconnect</button>
            </div>

            {d.idleWarn && (
              <div className="alert alert--info" role="status">
                <p className="alert__msg">Still there? This connection closes in about a minute if nothing is shared.</p>
                <button type="button" className="btn btn--ink btn--sm" onClick={d.touch}>Keep me connected</button>
              </div>
            )}

            <Dropzone onFiles={d.sendFiles} />

            {finished && (
              <div className="done" role="status">
                <p><b>All done!</b> Everything arrived safely. Keep sharing, or disconnect when you're finished.</p>
                <button type="button" className="btn btn--ink btn--sm" onClick={d.disconnect}>Disconnect</button>
              </div>
            )}

            <TransferList items={d.transfers} />
          </div>
        )}

        <footer className="foot">
          <p>Files travel straight between your devices and are never stored on a server.</p>
          {offlineReady && <span className="pill pill--ok">Works offline</span>}
          {needRefresh && !connected && (
            <button type="button" className="btn btn--butter btn--sm" onClick={applyUpdate}>Update ready: refresh</button>
          )}
        </footer>
      </main>
    </>
  )
}