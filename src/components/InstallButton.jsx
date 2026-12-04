import { isIOS, isStandalone, promptInstall, usePWA } from '../pwa'

export default function InstallButton() {
  const { canInstall } = usePWA()
  if (isStandalone()) return null

  if (canInstall) {
    return <button type="button" className="btn btn--butter btn--sm" onClick={promptInstall}>Install app</button>
  }
  if (isIOS()) {
    return (
      <details className="install">
        <summary className="btn btn--butter btn--sm">Install app</summary>
        <p>Tap the Share button in Safari, then <b>Add to Home Screen</b>.</p>
      </details>
    )
  }
  return null
}
