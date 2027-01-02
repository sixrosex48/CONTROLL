import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { Apertura } from './components/Apertura'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
    <Apertura />
  </StrictMode>,
)
