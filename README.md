# Dropsie

Send files between your phone and laptop, device to device. Nothing is uploaded to a server.
Works **online** (6-digit code / QR) and **offline** (QR pairing over WiFi or a hotspot). Installable as an app (PWA).

## Run locally
```bash
npm install
npm run dev
```
To test with a phone, put both on the same WiFi and open `http://<your-computer-ip>:5173`.
(The camera and install features need https or localhost, so use the deployed https link for those.)

## Deploy to Vercel (free)
Push the folder to GitHub, import the repo on vercel.com, press Deploy. Vite is detected automatically.

## How it works
- **File transfer:** WebRTC data channel, straight between the two devices, encrypted.
- **Online mode:** free public MQTT brokers introduce the two devices. Dropsie signals through every reachable broker so devices can still find each other if they connect to different brokers. No account or key.
- **Offline mode:** no server at all. The two devices exchange one QR code each (or paste text).
  Needs the app to be installed or opened once with internet, and both devices on the same network.
- **PWA:** the whole app is cached by a service worker, so it opens without internet after the first visit.
- **Delivery confirmation:** the receiver confirms each file, so "Delivered" really means it arrived.
- **Disconnect:** the connection stays open for more files. "Disconnect" closes it politely (the other device is told),
  and after 10 idle minutes it closes by itself.

## Optional settings (`.env`, copy from `.env.example`)
- `VITE_TURN_*`: a TURN relay for strict networks (school/office WiFi). Free tier at metered.ca.
- `VITE_MQTT_URLS`: your own list of `wss://` MQTT brokers.

## Good to know
- Very large files (over 2 GB) are refused: browsers keep received files in memory.
- Keep both screens awake during a transfer (Dropsie asks the phone to stay awake where supported).
- Broker topics are public, so don't share your 6-digit code with strangers. File contents are never sent through brokers.
- Sounds can be muted with the speaker button.
