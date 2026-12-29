import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import { connectStorage, loadState } from './app/persistence.js'
import { createStore, hydrated } from './app/store.js'
import './index.css'

const store = createStore(loadState())
connectStorage(store, hydrated)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </Provider>
  </StrictMode>,
)
