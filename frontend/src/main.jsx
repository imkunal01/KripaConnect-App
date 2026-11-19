import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import './index.css'
import { AuthProvider } from './context/AuthContext.jsx'
import { ShopProvider } from './context/ShopContext.jsx'
import { PurchaseModeProvider } from './context/PurchaseModeContext.jsx'
import { LocationProvider } from './context/LocationContext.jsx'
import { GoogleOAuthProvider } from '@react-oauth/google'
import AppToaster from './components/AppToaster.jsx'
import NetworkStatus from './components/NetworkStatus.jsx'

const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

// Intercept browser extension or Chrome PerformanceObserver soft-navigation errors
if (typeof window !== 'undefined') {
  window.addEventListener('error', (event) => {
    if (
      event?.message &&
      (event.message.includes('startTime') || event.message.includes('reportAllChanges'))
    ) {
      event.stopImmediatePropagation?.();
      event.preventDefault?.();
      return true;
    }
  });
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <GoogleOAuthProvider clientId={clientId}>
      <BrowserRouter>
        <AuthProvider>
          <PurchaseModeProvider>
            <LocationProvider>
              <ShopProvider>
                <App />
                <AppToaster />
                <NetworkStatus />
              </ShopProvider>
            </LocationProvider>
          </PurchaseModeProvider>
        </AuthProvider>
      </BrowserRouter>
    </GoogleOAuthProvider>
  </StrictMode>,
)
