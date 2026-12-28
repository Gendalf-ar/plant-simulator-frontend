import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import telegramSdk from '@twa-dev/sdk'
import './index.css'
import './styles/theme.css'; // ✅ добавить эту строку
import './styles/art.css'
import App from './App.tsx'
import { watchErrors } from './services/bugReport'
import { startCloudSave } from './services/cloudSave'

// SDK собран в CommonJS, и Vite отдаёт его как { default: WebApp }, хотя типы описывают сам WebApp.
// Явный вызов нужен ещё и затем, чтобы сборщик не выбросил SDK, создающий window.Telegram.
const WebApp = (telegramSdk as unknown as { default?: typeof telegramSdk }).default ?? telegramSdk
WebApp.ready()
watchErrors()
startCloudSave()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
