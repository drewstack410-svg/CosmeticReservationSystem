import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import './config/firebase.js'
import { ThemePaletteProvider } from './contexts/ThemePaletteProvider.jsx'
import { CompanyProvider } from './contexts/CompanyProvider.jsx'
import { migrateLegacyLocalStorageToDatabase } from './utils/migrateLocalStorage.js'
import { hydrateSessionFromDatabase } from './utils/sessionStorage.js'

async function bootstrap() {
  await migrateLegacyLocalStorageToDatabase()
  await hydrateSessionFromDatabase()

  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <ThemePaletteProvider>
        <CompanyProvider>
          <App />
        </CompanyProvider>
      </ThemePaletteProvider>
    </StrictMode>,
  )
}

bootstrap()
