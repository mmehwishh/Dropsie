import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/chewy'
import '@fontsource/fredoka/400.css'
import '@fontsource/fredoka/500.css'
import '@fontsource/fredoka/600.css'
import App from './App.jsx'
import { initPWA } from './pwa.js'
import './styles.css'

initPWA()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
