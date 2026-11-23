import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/medievalsharp/latin-400.css'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </StrictMode>,
)
