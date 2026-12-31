import { renderToString } from 'react-dom/server'
import App from './App'
import { load, pageFor } from './pages/registry'

export async function render(path: string) {
  await load(path)
  return { html: renderToString(<App initialPath={path} />), page: pageFor(path).key }
}
