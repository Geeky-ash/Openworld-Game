import { V, tau, cos, sin, dist } from './base'

// The bowl is split into 96 bays. Each gate opens one bay on either side
// of a radial aisle. The mesh, wall edges and map use the same coordinates.
export const venues = [
  { name: 'Wankhede', index: 3, s: 1550, x: 605, z: 119, r: 103, k: 1, gates: [48, 72, 0, 32] },
  { name: 'Brabourne', index: 1, s: 855, x: 508, z: 860, r: 102, k: 0.64, gates: [51, 72, 0, 24] },
]
export function radial(v, bay, radius, y = 0) {
  const a = (bay * tau) / 96
  return V(v.x + radius * cos(a), y, v.z + radius * sin(a))
}
export const isGate = (v, bay) => v.gates.includes((bay + 96) % 96)
export const insideVenue = (p) => venues.find((v) => dist(v, p) <= v.r + 1) || null
export const nearbyVenue = (p) => venues.find((v) => dist(v, p) < v.r + 92)
