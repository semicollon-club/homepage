import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import AuthProvider from './components/AuthProvider.tsx'
import WorkProvider from './components/WorkProvider.tsx'
import Router from './Router.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <WorkProvider>
        <Router />
      </WorkProvider>
    </AuthProvider>
  </StrictMode>,
)
