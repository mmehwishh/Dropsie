import { useSyncExternalStore } from 'react'
import { registerSW } from 'virtual:pwa-register'

let state = { offlineReady: false, needRefresh: false, canInstall: false }
let deferred = null
let updateSW = () => {}
const subs = new Set()
const set = (p) => { state = { ...state, ...p }; subs.forEach((f) => f()) }

export function initPWA() {
  if (navigator.serviceWorker?.controller) state = { ...state, offlineReady: true }
  updateSW = registerSW({
    onOfflineReady: () => set({ offlineReady: true }),
    onNeedRefresh: () => set({ needRefresh: true }),
  })
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; set({ canInstall: true }) })
  window.addEventListener('appinstalled', () => { deferred = null; set({ canInstall: false }) })
}

export const usePWA = () =>
  useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb) }, () => state)

export async function promptInstall() {
  if (!deferred) return
  deferred.prompt()
  await deferred.userChoice.catch(() => {})
  deferred = null
  set({ canInstall: false })
}
export const applyUpdate = () => updateSW(true)
export const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true
export const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent)
