// One chunk per page. The current page is loaded before hydration, so prerendered HTML never flashes.
import type { ComponentType } from 'react'
import { routes } from '../routes'

export type PageProps = { slug: string }
type Loader = () => Promise<{ default: ComponentType<PageProps> }>

const loaders: Record<string, Loader> = {
  home: () => import('./Home'),
  about: () => import('./About'),
  treatments: () => import('./Treatments'),
  treatment: () => import('./Treatment'),
  'patient-care': () => import('./PatientCare'),
  gallery: () => import('./Gallery'),
  resources: () => import('./Journal'),
  faqs: () => import('./Faqs'),
  contact: () => import('./Contact'),
  'book-appointment': () => import('./Book'),
  'dental-concerns': () => import('./Concerns'),
  legal: () => import('./Legal'),
  'not-found': () => import('./NotFound'),
}

export const cache: Record<string, ComponentType<PageProps>> = {}

export function pageFor(path: string): { key: string; slug: string } {
  if (!routes[path]) return { key: 'not-found', slug: '' }
  const [, a, b = ''] = path.split('/')
  if (!a) return { key: 'home', slug: '' }
  if (a === 'treatments') return { key: b ? 'treatment' : 'treatments', slug: b }
  return loaders[a] ? { key: a, slug: b } : { key: 'legal', slug: a }
}

export async function load(path: string) {
  const { key } = pageFor(path)
  cache[key] ??= (await loaders[key]()).default
}
