// import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { ToastContainer } from 'react-toastify'
import { Theme } from '@astryxdesign/core/theme'
import { themes, defaultThemeSlug } from './astryx-themes'
import { store } from './store/store'
import './index.css'
import 'react-toastify/dist/ReactToastify.css'
import './App.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  // <StrictMode>
  <Provider store={store}>
    <Theme theme={themes[defaultThemeSlug]}>
      <App />

      <ToastContainer
        position="top-right"
        autoClose={1500}
        hideProgressBar
        closeOnClick
        pauseOnHover={false}
        draggable={false}
        theme="colored"
      />
    </Theme>
  </Provider>
  // </StrictMode>,
)