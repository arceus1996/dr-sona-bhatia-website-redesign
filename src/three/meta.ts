// Shared by the DOM stage (posters) and the lazy 3D chunk. No three.js imports here.
import type { Light, Model } from '../content/treatments'

export type Controls = { yaw: number; pitch: number; dragging: boolean }
/** Mutable animation inputs; scenes write them from scroll or UI, frames read them. */
export type ExhibitState = { explode?: number; cut?: number; seat?: number; focus?: string; region?: string; shade?: number; step?: number; entry?: number; open?: number; morph?: number }
export type StageModel = Model | 'morph'

/** One canonical studio per model, so poster and live render are lit identically. */
export const LIGHT: Record<Model, Light> = {
  molar: 'cream', implant: 'cream', anatomy: 'cream', arch: 'bright', crown: 'cream', bridge: 'cream', restorative: 'cream',
  pediatric: 'bright', mirror: 'bright', instruments: 'bright', shade: 'bright', tray: 'cream', chair: 'bright', monogram: 'cream',
}
export const POSE: Record<Model, [number, number]> = {
  molar: [18, 28], implant: [8, 20], arch: [14, -22], anatomy: [4, 0], crown: [10, 28], bridge: [14, -18], restorative: [30, 20],
  pediatric: [14, 24], mirror: [4, -12], instruments: [6, -8], shade: [4, 0], tray: [42, 14], chair: [16, 24], monogram: [6, -18],
}
export const FILL: Record<Model, number> = {
  molar: 0.84, implant: 0.74, anatomy: 0.84, arch: 0.8, crown: 0.84, bridge: 0.84, restorative: 0.84, pediatric: 0.84,
  mirror: 0.84, instruments: 0.84, shade: 0.84, tray: 0.84, chair: 0.5, monogram: 0.8,
}
