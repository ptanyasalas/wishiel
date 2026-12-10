import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import 'material-symbols/rounded.css'
import './style.css'
// Avoid a previously installed production worker serving stale Vite assets on localhost.
if (import.meta.env.DEV && 'serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then(registrations => registrations.forEach(registration => registration.unregister()))
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>)
