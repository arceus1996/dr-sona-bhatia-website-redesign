export type Tier = 'desktop' | 'mobile' | 'low' | 'none'

let cached: Tier | undefined

/** Client only. Desktop GLBs are reserved for wide, fine-pointer viewports. */
export function detect(): Tier {
  if (cached) return cached
  const forced = new URLSearchParams(location.search).get('quality') as Tier | null
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }
  const pick = (): Tier => {
    if (forced && ['desktop', 'mobile', 'low', 'none'].includes(forced)) return forced
    if (nav.connection?.saveData) return 'none'
    try {
      const gl = document.createElement('canvas').getContext('webgl2')
      if (!gl) return 'none'
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    } catch { return 'none' }
    const small = matchMedia('(pointer: coarse)').matches || innerWidth < 1024
    if ((nav.deviceMemory && nav.deviceMemory <= 3) || (small && navigator.hardwareConcurrency <= 4)) return 'low'
    return small ? 'mobile' : 'desktop'
  }
  cached = pick()
  document.documentElement.dataset.quality = cached
  return cached
}
