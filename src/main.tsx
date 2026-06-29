import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import './styles/tokens.css'
import './styles/animations.css'
import './styles/grid.css'
import './styles/transport.css'
import LandingPage from './pages/LandingPage'
import WorkspacePage from './pages/WorkspacePage'

// StrictMode double-invokes useEffect in dev, which causes the AudioContext
// scheduler to start then immediately stop. Keep it off in dev, on in prod.
const isDev = import.meta.env.DEV

const app = (
  <BrowserRouter>
    <Routes>
      {/* Public landing — "/" */}
      <Route path="/" element={<LandingPage />} />

      {/* Studio workspace — "/studio" */}
      <Route path="/studio" element={<WorkspacePage />} />
    </Routes>
  </BrowserRouter>
)

createRoot(document.getElementById('root')!).render(
  isDev ? app : <StrictMode>{app}</StrictMode>,
)
