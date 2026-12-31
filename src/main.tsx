import { createRoot, hydrateRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { load } from './pages/registry'
import { readPath } from './router'

const root = document.getElementById('root')!
load(readPath()).then(() => {
  if (root.hasChildNodes()) hydrateRoot(root, <App />)
  else createRoot(root).render(<App />)
})
