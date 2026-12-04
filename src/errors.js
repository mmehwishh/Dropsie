// Har error ka ek simple, insaani jawab: kya hua, aur ab kya karna hai.
// kind: 'error' (kuch galat hua) | 'info' (sirf jankari)
// action: UI button ('retry' | 'offline')

const C = {
  NO_INTERNET: () => ({
    kind: 'info',
    title: "You're offline",
    message: 'Online mode needs the internet to introduce your two devices to each other.',
    steps: [
      'Open the Offline tab. It works with just WiFi or a phone hotspot, no internet needed.',
      'Or reconnect to the internet and come back to the Online tab.',
    ],
    action: 'offline',
  }),
  BROKERS_UNREACHABLE: () => ({
    kind: 'error',
    title: "Can't reach the matchmaking servers",
    message: 'Dropsie uses free public servers to introduce your devices. None of them answered.',
    steps: [
      'Check that your internet works by opening any website.',
      'Turn off VPN, custom DNS or ad-blockers, then try again.',
      'Try a different network, for example mobile data instead of WiFi.',
      'Still stuck? The Offline tab needs no internet at all.',
    ],
    action: 'retry',
  }),
  BAD_CODE: () => ({
    kind: 'error',
    title: "That code doesn't look right",
    message: 'Codes are exactly 6 digits.',
    steps: ['Look at the other device and type the digits under "My code".'],
  }),
  SELF_CODE: () => ({
    kind: 'error',
    title: "That's your own code",
    message: 'You need the code shown on the other device, not this one.',
    steps: ['Open Dropsie on the other device and read its 6-digit code.'],
  }),
  PEER_NOT_FOUND: ({ code }) => ({
    kind: 'error',
    title: "We couldn't find that device",
    message: `Nobody answered to code ${code}.`,
    steps: [
      'Double-check the 6 digits.',
      'Keep Dropsie open on the other device, on its Online tab, with the screen awake.',
      'Codes change when a page is refreshed, so read the code again if the other device reloaded.',
      'Both devices need internet in Online mode.',
    ],
  }),
  CONNECT_TIMEOUT: () => ({
    kind: 'error',
    title: 'Found the device, but could not link up',
    message: 'Your network may be blocking direct connections. School, office and some mobile networks do this.',
    steps: [
      'Put both devices on the same WiFi, or on one phone\'s hotspot.',
      'Turn off any VPN.',
      'Or use the Offline tab, which pairs devices on the same network without any server.',
    ],
    action: 'offline',
  }),
  LINK_FAILED: () => ({
    kind: 'error',
    title: 'The direct link failed',
    message: 'The two devices found each other, but the network would not let data pass between them.',
    steps: [
      'Switch both devices to the same WiFi or one phone\'s hotspot.',
      'Turn off any VPN and try again.',
      'The Offline tab is built for exactly this situation.',
    ],
    action: 'offline',
  }),
  PEER_BUSY: () => ({
    kind: 'error',
    title: 'That device is busy',
    message: 'It is already connected to someone else.',
    steps: ['Ask them to tap Disconnect first, then try again.'],
  }),
  CONNECTION_LOST: () => ({
    kind: 'error',
    title: 'The connection closed',
    message: 'The other device went away, locked its screen, or lost its signal.',
    steps: [
      'Keep both screens awake while you transfer files.',
      'Check that both devices still have WiFi.',
      'Pair again, then resend any file that did not finish.',
    ],
  }),
  PEER_LEFT: () => ({
    kind: 'info',
    title: 'The other device disconnected',
    message: 'They tapped Disconnect, so the link was closed on purpose. Files you already received are still here.',
    steps: ['Pair again whenever you want to share more.'],
  }),
  IDLE_TIMEOUT: () => ({
    kind: 'info',
    title: 'Disconnected to keep things tidy',
    message: 'Nothing was shared for 10 minutes, so Dropsie closed the connection.',
    steps: ['Pair again whenever you want to share more.'],
  }),
  NOT_CONNECTED: () => ({
    kind: 'error',
    title: 'Not connected yet',
    message: 'Pair with another device before sending files.',
    steps: ['Use Online mode with a code, or Offline mode with QR codes.'],
  }),
  FILE_TOO_BIG: ({ name }) => ({
    kind: 'error',
    title: 'That file is too big',
    message: `"${name}" is over 2 GB. Browsers keep received files in memory, so very large files can crash the other device.`,
    steps: ['Split it into smaller parts or zip it in pieces, then send again.'],
  }),
  WEBRTC_UNSUPPORTED: () => ({
    kind: 'error',
    title: "This browser can't do direct transfers",
    message: 'Dropsie needs WebRTC, which this browser does not offer.',
    steps: ['Open Dropsie in a recent Chrome, Edge, Safari or Firefox.'],
  }),
  START_FAILED: () => ({
    kind: 'error',
    title: 'Something went wrong while pairing',
    message: 'The connection could not be set up.',
    steps: ['Tap Start over and try again.', 'If it keeps happening, refresh the page.'],
  }),
  OFFLINE_BAD_CODE: () => ({
    kind: 'error',
    title: "That code isn't readable",
    message: 'It is incomplete or is not a Dropsie code.',
    steps: [
      'Scan the QR again, holding the camera steady and close.',
      'If you pasted text, copy the whole code from "DS1" to the very end.',
    ],
  }),
  OFFLINE_WRONG_CODE: ({ expected }) => ({
    kind: 'error',
    title: expected === 'offer' ? 'That is the reply code' : 'That is the first code',
    message:
      expected === 'offer'
        ? 'This device should scan the FIRST QR, shown by the device that tapped Start.'
        : 'This device should scan the REPLY QR, shown by the device that tapped Join.',
    steps: [
      expected === 'offer'
        ? 'Tap Start on the other device and scan the QR it shows.'
        : 'Scan the reply QR on the other device, not the one on this screen.',
    ],
  }),
  OFFLINE_NOT_STARTED: () => ({
    kind: 'error',
    title: 'No pairing in progress',
    message: 'This device has not started a connection yet, or it timed out.',
    steps: ['Tap Start over, then Start, and scan the reply again.'],
  }),
  OFFLINE_TIMEOUT: () => ({
    kind: 'error',
    title: 'Pairing timed out',
    message: 'The other device did not finish pairing in time.',
    steps: ['Tap Start over and run through the steps again, a little quicker this time.'],
  }),
  OFFLINE_LINK_FAILED: () => ({
    kind: 'error',
    title: "The devices couldn't reach each other",
    message: 'The codes were fine, but the two devices could not talk over your network.',
    steps: [
      'Make sure both devices are on the same WiFi, or on the same phone hotspot.',
      'Guest or public WiFi often blocks devices from seeing each other. A phone hotspot usually works.',
      'Turn off VPNs on both devices, then start over.',
    ],
  }),
  CODEC_UNSUPPORTED: () => ({
    kind: 'error',
    title: 'Please update your browser',
    message: 'This browser cannot read compressed codes.',
    steps: ['Update to a recent Chrome, Edge, Safari or Firefox and try again.'],
  }),
  CAMERA_DENIED: () => ({
    kind: 'error',
    title: 'Camera access is blocked',
    message: 'Dropsie needs your camera only to scan the QR code. Nothing is recorded or uploaded.',
    steps: [
      'Allow the camera in your browser\'s site settings, then try again.',
      'Or skip scanning: use "Can\'t scan?" to copy and paste the text code.',
    ],
  }),
  CAMERA_NONE: () => ({
    kind: 'error',
    title: 'No camera found',
    message: 'This device does not seem to have a usable camera.',
    steps: ['Use the text code instead: copy it on one device and paste it on the other.'],
  }),
  CAMERA_INSECURE: () => ({
    kind: 'error',
    title: 'The camera needs a secure page',
    message: 'Browsers only allow the camera on https:// pages or on localhost.',
    steps: ['Open the https:// version of Dropsie, or use the text code instead.'],
  }),
  CAMERA_FAILED: () => ({
    kind: 'error',
    title: "Couldn't start the camera",
    message: 'Another app may be using it.',
    steps: ['Close other apps that use the camera and try again, or use the text code.'],
  }),
}

export function makeError(code, ctx = {}) {
  const make = C[code] || C.START_FAILED
  return { code, ...make(ctx) }
}
