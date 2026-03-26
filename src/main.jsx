import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { store } from './store'
import { startTokenRefresh } from './store/tokenRefreshMiddleware'
import './index.css'
import App from './App.jsx'

// Start silent token refresh if user is already logged in
if (store.getState().auth.refreshToken) {
  startTokenRefresh(store);
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </StrictMode>,
)
