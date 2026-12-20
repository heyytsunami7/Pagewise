import React from 'react'
import ReactDOM from 'react-dom/client'
import './index.css'
import { useThemeStore } from "./store/themeStore.js"
import "@fontsource-variable/outfit"
import "@fontsource-variable/dm-sans"
import "@fontsource-variable/dm-sans/wght-italic.css"
import "@fontsource/ibm-plex-mono/400.css"
import "@fontsource/ibm-plex-mono/500.css"
import "@fontsource/ibm-plex-mono/700.css"
import { RouterProvider } from 'react-router-dom'
import router from './router/router.jsx'
import { useAuthStore } from "./store/authStore.js"
import Toaster from "./components/Toaster.jsx"
import ErrorBoundary from "./components/ErrorBoundary.jsx"
// Start listening to Firebase login state once, before the first render.
useAuthStore.getState().init()
// Follow the system light/dark setting until the visitor picks one.
useThemeStore.getState().init()
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <RouterProvider router={router} />
      <Toaster />
    </ErrorBoundary>
  </React.StrictMode>,
)
