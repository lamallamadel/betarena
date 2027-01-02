import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import './fonts'
import './index.css'
import './i18n'
import App from './App.tsx'
import { AuthProvider } from './context/AuthContext.tsx'
import { FeatureFlagsProvider } from './context/FeatureFlagsContext.tsx'
import { applyTheme } from './hooks/useTheme.ts'
import { applyInterfaceChoice } from './next/interfaceChoice.ts'

applyInterfaceChoice()
applyTheme()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <FeatureFlagsProvider>
          <App />
        </FeatureFlagsProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
