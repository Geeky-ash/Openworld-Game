import {
  T,
  V,
  paint,
  std,
  Surface,
  route,
  dir,
  right,
  stamp,
  box,
  PI,
  tau,
  sin,
  cos,
  map,
  end,
  scene,
} from './base'

// Separate stream so scenery changes never reshuffle traffic or people.
let state = 71
function noise() {
  state = (Math.imul(1664525, state) + 1013904223) >>> 0
  return state / 4294967296
}
const crown = new T.IcosahedronGeometry(1, 0)
const leaves = std(0xffffff, {
  map: paint(
    128,
    128,
    (c) => {
      c.fillStyle = '#746d55'
      c.fillRect(0, 0, 128, 128)
      for (let i = 0; i < 920; i++) {
        c.fillStyle = ['#9b9c78', '#dbdf99', '#f4f7c4', '#787955', '#b9c980'][i % 5]
        c.beginPath()
        c.ellipse(noise() * 136 - 4, noise() * 136 - 4, 2, 4.5, noise() * PI, 0, tau)
        c.fill()
      }
    },
    true,
  ),
})
export function hedge(p, color) {
  for (const side of [-1, 1]) {
    const q = p.clone().addScaledVector(dir(p.h), side * 0.5)
    q.addScaledVector(right(p.h), noise() * 0.14 - 0.07)
    stamp(crown, leaves, q, V(0.68, 0.32 + noise() * 0.22, 0.87), color, p.h + noise() * 0.6, 130, false)
  }
}
export function balcony(at, a, y, yaw) {
  if (noise() > 0.34) return
  const pot = at(a, y + 1.08, 1.09)
  box(pot, 0.32, 0.22, 1.38, 0xaf6246, yaw, 105, false)
  for (let i = -1; i <= 1; i++)
    stamp(
      crown,
      leaves,
      at(a + i * 0.43, y + 1.29, 1.13),
      V(0.26, 0.21 + noise() * 0.24, 0.4),
      i === 0 && noise() < 0.38 ? 0xf05a91 : 0x689039,
      yaw,
      130,
      false,
    )
}

function pavement() {
  // A single atlas and draw for cast-iron grates, worn arrows and inlaid promenade tiles.
  const atlas = paint(768, 256, (c) => {
    c.fillStyle = '#393b39'
    c.fillRect(4, 4, 248, 248)
    c.strokeStyle = '#77756d'
    c.lineWidth = 5
    c.strokeRect(10, 10, 236, 236)
    for (let i = 0; i < 11; i++)
      for (const x of [23, 134]) {
        c.fillStyle = '#86837b'
        c.fillRect(x, 23 + i * 20, 98, 12)
        c.fillStyle = '#171a1b'
        c.fillRect(x, 21 + i * 20, 98, 11)
      }
    c.fillStyle = '#eee9d5'
    c.beginPath()
    for (const [x, y] of [
      [384, 6],
      [501, 88],
      [410, 70],
      [410, 248],
      [358, 248],
      [358, 70],
      [267, 88],
    ])
      c.lineTo(x, y)
    c.fill()
    c.clearRect(256, 140, 256, 2)
    c.translate(640, 128)
    for (const [r, col] of [
      [122, '#564940'],
      [117, '#dfc199'],
      [109, '#315056'],
      [91, '#d4b68a'],
      [87, '#426065'],
    ]) {
      c.fillStyle = col
      c.beginPath()
      c.arc(0, 0, r, 0, tau)
      c.fill()
    }
    for (let i = 0; i < 16; i++) {
      c.rotate(PI / 8)
      c.fillStyle = '#edd5ad'
      c.fillRect(-2, 95, 4, 10)
      c.beginPath()
      c.moveTo(-12, 0)
      c.lineTo(0, i % 2 ? 83 : 51)
      c.lineTo(12, 0)
      c.fill()
    }
    c.setTransform(1, 0, 0, 1, 0, 0)
    for (let i = 0; i < 7500; i++) c.clearRect(256 + noise() * 510, noise() * 256, noise() * 4, 1.6)
  })
  const surf = new Surface()
  function tile(s, d, y, w, l, index, reverse = false) {
    const p = route(s, d, y),
      u = right(p.h),
      v = dir(p.h)
    const at = (a, b) =>
      p
        .clone()
        .addScaledVector(u, a * w * 0.5)
        .addScaledVector(v, b * l * 0.5)
    const k = reverse ? -1 : 1
    surf.quad(at(-k, -k), at(k, -k), at(k, k), at(-k, k), 1 / 3, 1, 0xffffff, index / 3)
  }
  for (let s = 12; s < end - 6; s += 24) {
    if (map.joins.every((j) => Math.abs(j - s) > 10)) {
      for (const side of [-1, 1]) {
        tile(s, side * 12.12, 0.018, 0.42, 0.89, 0)
        if (s % 120 === 36)
          for (const lane of [2.86, 6.55, 10.08]) tile(s, side * lane, 0.018, 1.04, 3.7, 1, side > 0)
      }
    }
    if (s < 2910 && s % 72 === 12) tile(s, -19.5, 0.174, 1.42, 1.42, 2)
  }
  surf.build(std(0xffffff, { map: atlas, alphaTest: 0.48 }))
}

// Assemble the whole anchored fleet in one mesh.
function sailboats() {
  const sails = new Surface()
  for (let s = 90; s < 2770; s += 150 + noise() * 150) {
    for (let n = 0; n < 2; n++) {
      const p = route(s + n * 35, -95 - noise() * 195, -1.74)
      const h = p.h + noise() * 1.8 - 0.9,
        f = dir(h),
        r = right(h),
        scale = 0.72 + noise() * 0.68
      const at = (x, y, z) =>
        p
          .clone()
          .addScaledVector(f, z * scale)
          .addScaledVector(r, x * scale)
          .setY(p.y + y * scale)
      const panel = (a, b, c, d, color) => sails.quad(at(...a), at(...b), at(...c), at(...d), 1, 1, color)
      const stripe = [0xb5472b, 0x1a6274, 0xd79836, 0x214362][Math.floor(noise() * 4)]
      for (const l of [-1, 1]) {
        panel([l, -0.2, -4], [l, 0.98, -4], [l, 0.98, 2], [l, -0.2, 2], stripe)
        panel([l, -0.2, 2], [l, 0.98, 2], [0, 1.2, 5], [0, -0.2, 4], stripe)
        panel([l, 0.73, -4], [l, 1, -4], [l, 1, 2], [l, 0.73, 2], 0xfff6df)
        if (l === 1) panel([l, 0.98, -4], [l, -0.2, -4], [-l, -0.2, -4], [-l, 0.98, -4], stripe)
        if (l === 1) panel([0, 1.45, 0.34], [0.38, 1.5, 4.4], [0, 9, 0.34], [0, 9, 0.34], 0xe6deca)
      }
      panel([-0.07, 0.8, 0.15], [0.07, 0.8, 0.15], [0.07, 11, 0.15], [-0.07, 11, 0.15], 0x503d2a)
      panel([0, 1.7, -4.15], [0, 1.7, 0], [0, 10.6, 0], [0, 10.6, 0], 0xfff9ea)
      panel([0, 1.3, -4.15], [0, 1.3, 0], [0, 1.65, 0], [0, 1.65, -4.15], stripe)
    }
  }
  sails.build(std(0xffffff))
}
const circuits = Array.from({ length: 9 }, (_, i) => route(185 + i * 360, -82))
let birds
export function waterfront() {
  pavement()
  sailboats()
  const wing = new Surface()
  for (const side of [-1, 1]) {
    const a = V(0, 0, 0.27),
      b = V(0.44 * side, 0.22, 0.14),
      c = V(0.48 * side, 0.22, -0.16),
      d = V(0, 0, -0.12)
    wing.quad(a, b, c, d, 1, 1, 0xfffaf2)
    wing.quad(b, V(side, 0, 0.25), V(side, 0, 0.25), c, 1, 1, 0x605954)
  }
  birds = new T.InstancedMesh(wing.geometry(), std(0xffffff, { vertexColors: true, side: T.DoubleSide }), 54)
  birds.frustumCulled = false
  scene.add(birds)
}
const gull = new T.Object3D()
export function fly(time, night) {
  if (!birds) return
  birds.visible = !night
  if (night) return
  // Use fixed circuits so birds stay in place when the camera turns.
  for (let i = 0; i < birds.count; i++) {
    const t = time * 0.22 + i * 0.21,
      radius = 25 + (i % 4) * 5
    const center = circuits[Math.floor(i / 6)]
    gull.position.set(center.x + radius * cos(t), 8 + (i % 5) * 1.7 + sin(2 * t), center.z + radius * sin(t))
    gull.rotation.set(0.08 * cos(t), PI - t, 0.21 * sin(t * 3), 'YXZ')
    gull.updateMatrix()
    birds.setMatrixAt(i, gull.matrix)
  }
  birds.instanceMatrix.needsUpdate = true
}
