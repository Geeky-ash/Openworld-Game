import { balcony } from './details'
import {
  T,
  V,
  map,
  scene,
  mesh,
  flat,
  std,
  paint,
  textMap,
  Surface,
  stamp,
  box,
  beam,
  barrier,
  walls,
  route,
  project,
  end,
  dir,
  right,
  sin,
  cos,
  atan2,
  PI,
  tau,
  mix,
  min,
  max,
  clamp,
  hypot,
  abs,
  rand,
  pick,
  floor,
  round,
} from './base'
import { turf, cement, lightMat, night } from './coast'
import { venues, radial, isGate } from './stadium'
import plasterURL from '../assets/rough_plaster_03_diff.jpg'
const logoPlane = new T.PlaneGeometry()
function plaque(p, h, w, l, name, bg, fg, far = 155) {
  const m = flat(0xffffff, { map: textMap(name, bg, fg, 768, round(clamp((768 * l) / w, 56, 210))) })
  stamp(logoPlane, m, p, V(w, l, 1), 0xffffff, h, far, false)
}
function facade(kind) {
  const tower = kind == 2
  let t = paint(
    1024,
    1024,
    (c, w, h) => {
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          let x = i * 256,
            y = j * 256
          c.fillStyle = pick(['#ddd9cc', '#ece7dc', '#e5e2da', '#f2efe4'])
          c.fillRect(x, y, 256, 256)
          let a = tower ? 10 : 32,
            b = tower ? 21 : 40,
            k = 256 - a * 2,
            l = tower ? 196 : 154
          c.fillStyle = '#989485'
          c.fillRect(x + a - 7, y + b - 5, k + 14, l + 16)
          c.fillStyle = '#fffbee'
          c.fillRect(x + a - 5, y + b - 4, k + 10, l + 8)
          let grad = c.createLinearGradient(x, y, x + 58, y + 200)
          grad.addColorStop(0, pick(['#748795', '#9a9e9b', '#617c88', '#5c6669']))
          grad.addColorStop(0.45, pick(['#4f595e', '#505d67', '#3c464b', '#405466']))
          grad.addColorStop(1, pick(['#1f262d', '#474438', '#33383a']))
          c.fillStyle = grad
          c.fillRect(x + a, y + b, k, l)
          if (rand() < 0.6) {
            c.fillStyle = pick(['#dac4a4a8', '#bda99abc', '#d6eff281', '#e4bf879c'])
            const curtainWidth = k * rand(0.23, 0.93)
            c.fillRect(x + a, y + b, curtainWidth, l)
            for (let fold = 0; fold < curtainWidth - 6; fold += 8) {
              c.fillStyle = '#392e273c'
              c.fillRect(x + a + fold, y + b, 3, l)
              c.fillStyle = '#fff7dd33'
              c.fillRect(x + a + fold + 3, y + b, 2, l)
            }
          }
          if (rand() < 0.33) {
            c.fillStyle = '#27272882'
            for (let n = 0; n < l * rand(0.5, 1); n += 6) c.fillRect(x + a, y + b + n, k, 2)
          }
          c.fillStyle = '#c3e4ff1c'
          c.beginPath()
          c.moveTo(x + a, y + b + l * 0.43)
          c.lineTo(x + a + k * 0.48, y + b)
          c.lineTo(x + a + k * 0.73, y + b)
          c.lineTo(x + a, y + b + l * 0.7)
          c.fill()
          c.fillStyle = '#3e3931'
          c.fillRect(x + 124, y + b, 8, l)
          c.fillRect(x + a, y + b + 42, k, 6)
          c.fillStyle = '#d8d5ce'
          c.fillRect(x + 125, y + b, 4, l)
          c.fillRect(x + a, y + b + 44, k, 3)
          if (!tower && rand() < 0.45) {
            c.fillStyle = '#403c37'
            c.fillRect(x + 146, y + 177, 75, 42)
            c.fillStyle = '#e6dfcd'
            c.fillRect(x + 146, y + 173, 75, 39)
            c.fillStyle = '#686660'
            c.beginPath()
            c.arc(x + 169, y + 192, 16, 0, tau)
            c.fill()
            for (let n = 0; n < 8; n++) {
              c.fillStyle = '#64645e'
              c.fillRect(x + 191, y + 179 + n * 4, 24, 2)
            }
          }
          let shadow = c.createLinearGradient(x, y, x, y + 60)
          shadow.addColorStop(0, '#241e18a1')
          shadow.addColorStop(1, '#332a1e00')
          c.fillStyle = shadow
          c.fillRect(x, y, 256, 60)
          c.fillStyle = kind === 1 ? '#847662' : '#c6c1b5'
          c.fillRect(x, y + 231, 256, 21)
          c.fillStyle = '#ffffef'
          c.fillRect(x, y + 230, 256, 5)
        }
      for (let i = 0; i < 18000; i++) {
        c.fillStyle = 'rgba(50,39,30,' + rand(0.01, 0.11) + ')'
        c.fillRect(rand(0, w), rand(0, h), rand(1, 4), rand(1, 8))
      }
    },
    true,
  )
  let m = std(0xffffff, { map: t })
  m.onBeforeCompile = (s) => {
    s.uniforms.night = night
    s.fragmentShader =
      'uniform float night;\n' +
      s.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
  vec2 win=vMapUv*4.0;vec2 panel=fract(win);
  float a=fract(sin(dot(floor(win),vec2(13.18,71.87)))*1921.6);
  if(panel.x>.16&&panel.x<.84&&panel.y>.26&&panel.y<.83&&a>.62)
    totalEmissiveRadiance+=vec3(.99,.59,.26)*night*(.6+a)*sampledDiffuseColor.rgb;`.replace(
          'sampledDiffuseColor',
          'diffuseColor',
        ),
      )
  }
  return m
}
const plaster = new T.TextureLoader().load(plasterURL)
plaster.wrapS = plaster.wrapT = T.RepeatWrapping
plaster.colorSpace = T.SRGBColorSpace
const stone = std(0xffffff, { map: plaster }),
  rail = 0x464746
const glass = paint(
  512,
  256,
  (c, w, h) => {
    let g = c.createLinearGradient(0, 0, 100, h)
    g.addColorStop(0, '#18242b')
    g.addColorStop(0.6, '#5e7178')
    g.addColorStop(1, '#302e29')
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 5; i++) {
      let x = i * 102
      c.fillStyle = '#c2c1af'
      c.fillRect(x + 6, 40, 95, 3)
      c.fillStyle = '#cfc3a943'
      c.fillRect(x + 5, 54, 91, 118)
      for (let y = 58; y < 164; y += 5) {
        c.fillStyle = '#1f1f2073'
        c.fillRect(x + 5, y, 92, 1)
      }
      c.fillStyle = '#292926'
      c.fillRect(x, 0, 5, 256)
      c.fillStyle = '#e4d7c4'
      c.fillRect(x + 5, 0, 2, 256)
      c.fillStyle = '#fff1c088'
      c.fillRect(x + 19, 20, 58, 4)
      c.fillStyle = '#ffd567'
      c.fillRect(x + 13, 174, 80, 5)
    }
  },
  true,
)
const doors = std(0xd6dde5, { map: glass, roughness: 0.23, metalness: 0.48, side: T.DoubleSide })
const front = new Surface()
function blockDetails(p, x, z, h, levels, color, name, s) {
  let c = V(x, 0, z),
    heading = route(s).h,
    r = right(heading),
    f = dir(heading)
  let best = -1,
    mid,
    width,
    along,
    out
  for (let i = 0; i < p.length; i++) {
    let a = V(p[i][0], 0, p[i][1]),
      k = p[(i + 1) % p.length],
      b = V(k[0], 0, k[1]),
      w = a.distanceTo(b)
    let v = b.clone().sub(a).normalize(),
      q = a.clone().lerp(b, 0.5),
      score = abs(f.dot(v)) * w * 0.6 - q.clone().sub(c).dot(r)
    if (score > best) {
      best = score
      mid = q
      width = w
      along = v
      if (v.dot(f) < 0) v.negate()
      out = V(v.z, 0, -v.x)
    }
  }
  if (width < 6) return
  let yaw = atan2(along.x, -along.z),
    at = (a, b, d) => mid.clone().addScaledVector(along, a).addScaledVector(out, d).setY(b)
  let w = width * 0.91,
    trim = pick([0xe5ddc7, 0xeedeba, 0x9baab0, 0xf1e2d5, 0xadd4c4, 0xbe8856])
  if (h < 45) {
    for (let j = 1; j <= levels; j++) {
      let y = (j * h) / levels
      box(at(0, y, 0.46), 1.23, 0.22, width + 0.15, color, yaw, 460)
      box(at(0, y - 0.16, 0.89), 0.26, 0.14, width + 0.2, trim, yaw, 280)
      if (j < levels) {
        for (let d of [-1, 1]) {
          let a = d * w * 0.31
          box(at(a, y + 0.48, 0.97), 0.16, 0.76, w * 0.34, color, yaw, 210)
          box(at(a, y + 0.64, 1.06), 0.04, 0.08, w * 0.34, trim, yaw, 190)
          balcony(at, a, y, yaw)
          box(at(a, y + 1, 1.03), 0.07, 0.07, w * 0.34, rail, yaw, 170)
          for (let n of [-1, 0, 1])
            beam(at(a + n * w * 0.158, y + 0.81, 1), at(a + n * w * 0.158, y + 1, 1), 0.035, rail, 160)
        }
      }
    }
    for (let k of [-1, 0, 1]) box(at(k * 0.56, h * 0.55, 0.56), 1.3, h * 1.07, 0.37, trim, yaw, 260)
    box(at(0, h + 1, 0.17), 1.18, 2, 3.3, color, yaw)
  } else
    for (let j = 0; j < width; j += 3.6)
      box(at(j - width * 0.5, h * 0.5, 0.22), 0.6, h, 0.32, 0xd4c6ac, yaw, 580)
  let ww = min(11, w * 0.72)
  box(at(0, 1.6, -0.03), 0.8, 3.2, w, 0x4c4740, yaw, 170)
  front.quad(
    at(-w * 0.5, 0, 0.38),
    at(w * 0.5, 0, 0.38),
    at(w * 0.5, 3.04, 0.38),
    at(-w * 0.5, 3.04, 0.38),
    round(w / 6),
    1,
  )
  if (w > 10)
    for (let j of [-1, 1]) {
      let loc = at(j * 3.1, 0.4, 1.65)
      box(loc, 1, 0.76, 1, 0x80644c, yaw, 125)
      box(loc.clone().setY(0.95), 1.1, 0.6, 1.08, 0x56742d, yaw, 125)
    }
  for (let j = -w / 2; j <= w / 2; j += 3.35) box(at(j, 1.85, 0.58), 0.65, 3.7, 0.53, color, yaw, 190)
  box(at(0, 3.32, 0.95), 2.2, 0.33, w, color, yaw, 220)
  if (name) {
    let label = name.split(',')[0].toUpperCase()
    plaque(at(0, 3.02, 2.08), yaw + PI / 2, ww, 0.84, label, '#292f31', '#ffeaac', 210)
    if (h > 28) plaque(at(0, h - 2, 1.18), yaw + PI / 2, min(23, w), 2.7, label, '#393e47', '#fff0cb', 640)
  }
}
export function city() {
  const faces = [facade(0), facade(1), facade(2)],
    parts = new Map(),
    top = new Surface()
  for (let [p, height, name, d] of map.buildings) {
    let x = 0,
      z = 0
    for (let [a, b] of p) {
      x += a / p.length
      z += b / p.length
    }
    if (name === 'Air-India Building') height = 101
    if ((x - 605) ** 2 + (z - 119) ** 2 < 104 ** 2 || (x - 508) ** 2 + (z - 860) ** 2 < 101 ** 2) continue
    let c = V(x, 0, z),
      color = pick([
        0xefa996, 0xf1e5ca, 0xe4ce9e, 0xfff2de, 0xe9d5bd, 0xc3d7d1, 0xd3d9da, 0xf8e1c7, 0xd9ceb8, 0xffefcb,
      ])
    let h = height,
      levels = max(1, round(h / 3.32)),
      kind = h > 40 ? 2 : floor(rand(0, 2)),
      r = 0
    let key = [floor(x / 450), floor(z / 450), kind].join(',')
    if (!parts.has(key)) parts.set(key, { surf: new Surface(), kind })
    let surf = parts.get(key).surf
    for (let i = 0; i < p.length; i++) {
      let [a, b] = p[i],
        [u, v] = p[(i + 1) % p.length],
        w = hypot(a - u, b - v)
      r = max(r, hypot(a - x, b - z))
      surf.quad(
        V(a, -0.2, b),
        V(u, -0.2, v),
        V(u, h, v),
        V(a, h, b),
        max(1, round(w / 3.25)) * 0.25,
        levels * 0.25,
        color,
      )
      if (d < 120 && w > 1) {
        let yaw = atan2(u - a, b - v)
        box(V((a + u) / 2, h + 0.1, (b + v) / 2), 0.46, 0.75, w + 0.25, color, yaw, 490)
        if (d < 60)
          for (let j = 1; j < levels; j++)
            box(V((a + u) / 2, (h * j) / levels, (b + v) / 2), 0.54, 0.18, w + 0.12, color, yaw, 230)
      }
    }
    top.floor(p, h, 8, 0xb0a694)
    walls.push({ x, z, pts: p, r })
    if (d < 125) {
      let size = clamp(r * 0.32, 1, 7)
      box(c.clone().setY(h + 1.33), size, 2.8, size * 0.8, 0xe0d3be, 0, 530)
      beam(V(x + size, h, z), V(x + size, h + 2.2, z), 1.35, 0x393a39, 380)
      if (rand() > 0.43) beam(V(x, h, z), V(x, h + rand(5, 9), z), 0.045, 0x30302a, 390)
    }
    if (d < 49) blockDetails(p, x, z, h, levels, color, name, project(c).s)
  }
  for (let { surf, kind } of parts.values()) surf.build(faces[kind], true)
  front.build(doors)
  top.build(stone, true)
  // The skyline across Back Bay and the higher floors beyond the playable district.
  let towers = new Surface()
  for (let i = 0; i < 690; i++) {
    let x,
      z,
      h = rand(27, 115),
      w = rand(12, 38)
    if (i < 310) {
      let [a, b] = pick(map.hill.slice(1, 42))
      x = a - rand(45, 360)
      z = b - rand(70, 360)
    } else if (i < 500) {
      x = rand(-2100, 1280)
      z = rand(-2240, -1945)
    } else {
      x = rand(1040, 1570)
      z = rand(-1650, 1770)
    }
    let col = pick([0xa1b1bb, 0xd0cfc5, 0xc4c4b9, 0x97a2a7])
    for (let j = 0; j < 4; j++) {
      let pt = (j, y) => V(x + w * cos((j * PI) / 2 + 0.6), y, z + w * sin((j * PI) / 2 + 0.6))
      towers.quad(pt(j, -2), pt(j + 1, -2), pt(j + 1, h), pt(j, h), w / 10, h / 13, col)
    }
  }
  towers.build(faces[2])
  for (const venue of venues) stadium(venue)
}
function stadium(venue) {
  const { x, z, r, k, gates } = venue
  const label = venue.name.toUpperCase() + ' STADIUM'
  const ring = new Surface(),
    field = new Surface(),
    canopy = new Surface(),
    stands = new Surface(),
    markings = new Surface(),
    seats = [0x317aa5, 0x256ca1, 0x4681be, 0x438eb0, 0xe2e7e8]
  const pt = (i, d, h) => radial(venue, i, d, h)
  const passage = new Surface()
  const firstRow = Math.ceil((5.6 / k - 2) / 0.99)
  for (let i = 0; i < 96; i++) {
    const open = isGate(venue, i) || isGate(venue, i + 1)
    let quad = (s, d, h, e, l, col) =>
      s.quad(pt(i, d, h * k), pt(i + 1, d, h * k), pt(i + 1, e, l * k), pt(i, e, l * k), 1, 1, col)
    // Alternate mowing direction across the outfield, keeping turf UVs continuous.
    for (let band = 0; band < 15; band++) {
      const inner = band * 5,
        outer = min(74, inner + 5)
      const corners = [
        pt(i, inner, 0.025),
        pt(i + 1, inner, 0.025),
        pt(i + 1, outer, 0.025),
        pt(i, outer, 0.025),
      ]
      field.quad(...corners, 1, 1, band % 2 ? 0xc9e487 : 0xb4d576)
    }
    quad(markings, 68, 0.05 / k, 68.45, 0.31 / k, i % 8 < 4 ? 0x17629a : 0xfaf2cf)
    quad(markings, 68.45, 0.31 / k, 68.83, 0.05 / k, 0xfaf2cf)
    const circle = (j, r) => pt(j, r, 0.056).add(V(0, 0, i < 48 ? 10 : -10))
    markings.quad(circle(i, 27.35), circle(i + 0.47, 27.35), circle(i + 0.47, 27.49), circle(i, 27.49))
    if (!open) quad(ring, 74, 0, 78, 2, 0xeae3dd)
    for (let j = 0; j < 26; j++) {
      let d = 76 + j * 0.95,
        h = 2 + j * 0.99
      const color = i % 8 === 0 || j % 9 === 0 ? 0xe2e1cf : pick(seats)
      if (!open || j >= firstRow) quad(stands, d, h, d + 1, h + 0.99, color)
    }
    quad(ring, 100, 28, r, 28, 0xbdbbab)
    beam(pt(i, 68, 0.061), pt(i + 1, 68, 0.061), 0.071, 0xfffaf3, 180)
    if (i % 4 === 0 && !gates.some((n) => Math.abs(n - i) <= 3)) {
      let mid = pt(i, 73, 1.35),
        yaw = atan2(x - mid.x, mid.z - z) + PI
      plaque(
        mid,
        yaw,
        18.6,
        1.94,
        i % 8 ? 'MARINE DRIVE' : 'MUMBAI  •  CRICKET',
        i % 8 ? '#114175' : '#ba4632',
        '#ffffff',
        178,
      )
    }
    quad(ring, r, 28, r, open ? 5.5 / k : 0, 0x647485)
    for (let j = 0; j < 4; j++) {
      const bottom = Math.max(open ? 5.5 / k : 0, 6 * j + 2)
      if (bottom < 6 * j + 5) quad(ring, r + 0.13, bottom, r + 0.13, 6 * j + 5, j % 2 ? 0xbfc4c4 : 0xe5e3de)
    }
    beam(pt(i, r + 0.5, isGate(venue, i) ? 6.6 : 0), pt(i, r + 0.5, 29 * k), 0.59, 0xe5ddc6, 605)
    if (open) {
      const lip = 76 + firstRow * 0.95
      quad(passage, 73, 0.018 / k, r + 2, 0.018 / k, 0xa7b1b9)
      quad(passage, 74, 5.5 / k, r + 1, 5.5 / k, 0x263645)
      quad(passage, 74, 5.5 / k, lip, 2 + firstRow * 0.99, 0x304451)
    }
    let height = (n) => (32 + 4 * abs(sin((n * PI) / 8))) * k
    if (k === 1 || i % 32 < 23) {
      canopy.quad(
        pt(i, r + 5, height(i)),
        pt(i + 1, r + 5, height(i + 1)),
        pt(i + 1, 78, height(i + 1) + 2),
        pt(i, 78, height(i) + 2),
        1,
        2,
        0xfff6dd,
      )
      if (i % 2 === 0) {
        beam(pt(i, r, 25 * k), pt(i, 78, height(i) + 2), 0.32, 0xc7cbcf, 650)
        beam(pt(i, r, 25 * k), pt(i, r + 4, height(i)), 0.28, 0xe8dfc9, 640)
      }
    }
    if (i % 24 === 12) {
      let a = pt(i, r - 2, 0),
        b = pt(i, r - 7, 62 * k)
      beam(a, b, 1.07, 0x687583, 1200)
      box(b, 0.8, 7, 15, 0x303941, (-i * tau) / 96, 1250)
      for (let j = -3; j <= 3; j++)
        for (let n = -1; n <= 1; n++) {
          let p = b.clone().addScaledVector(V(-sin((i * tau) / 96), 0, cos((i * tau) / 96)), j * 2.08)
          p.y += n * 2.1
          box(p, 1, 1.86, 1.86, 0xfffadc, (-i * tau) / 96, 1200, false, lightMat)
        }
    }
  }
  // One collision outline per continuous section of seating, open at both ends of every tunnel.
  const ordered = [...gates].sort((a, b) => a - b)
  for (const [j, start] of ordered.entries()) {
    const stop = ordered[j + 1] ?? ordered[0] + 96
    const pts = []
    for (let i = start + 1; i < stop; i++) {
      const a = pt(i, r + 1.16)
      pts.push([a.x, a.z])
    }
    for (let i = stop - 1; i > start; i--) {
      const b = pt(i, 72.7)
      pts.push([b.x, b.z])
    }
    walls.push({ x, z, r: r + 1.2, pts })
  }
  for (const [number, i] of gates.entries()) {
    const yaw = (i * tau) / 96 - PI / 2
    const gate = 'GATE ' + (number + 1)
    const navy = 0x16374d,
      gold = 0xffcc34
    box(pt(i, r + 0.7, 5.94), 14.6, 1.58, 0.68, navy, yaw, 285)
    plaque(pt(i, r + 1.06, 5.94), yaw, 14.3, 1.38, label + '   /   ' + gate, '#12334b', '#ffdf64', 240)
    box(pt(i, 74, 5.18), 10, 1.1, 0.44, navy, yaw, 210)
    plaque(pt(i, 73.76, 5.18), yaw + PI, 9.8, 0.97, 'EXIT   /   ' + gate, '#0b594b', '#ffffff', 205)
    for (let side of [-1, 1]) {
      const wall = i + side
      passage.quad(
        pt(wall, 73, 0),
        pt(wall, r + 1, 0),
        pt(wall, r + 1, 5.5),
        pt(wall, 73, 5.5),
        6,
        1,
        0x547487,
      )
      for (const [y, h, col] of [
        [0.59, 1.12, navy],
        [1.22, 0.14, gold],
      ]) {
        const edge = wall - side * 0.02
        passage.quad(
          pt(edge, 73, y - h / 2),
          pt(edge, r + 1, y - h / 2),
          pt(edge, r + 1, y + h / 2),
          pt(edge, 73, y + h / 2),
          1,
          1,
          col,
        )
      }
      box(pt(wall, r + 1.06, 2.6), 0.46, 5.2, 0.44, navy, yaw, 190)
      box(pt(wall, r + 1.3, 2.6), 0.16, 5.2, 0.05, gold, yaw, 190, false, lightMat)
      beam(pt(i + side * 0.7, 73, 0.04), pt(i + side * 0.7, r + 2, 0.04), 0.063, gold, 155, false, lightMat)
    }
    for (let d = 76; d < r; d += 5) {
      box(pt(i, d, 5.39), 4.4, 0.13, 0.4, navy, yaw, 160)
      box(pt(i, d, 5.3), 4.1, 0.06, 0.32, 0xffffff, yaw, 160, false, lightMat)
    }
  }
  passage.build(std(0xffffff), true)
  for (const side of [-1, 1])
    for (let j = -10; j < 10; j += 2)
      box(V(x + side * 27.42, 0.054, z + j + 0.5), 0.14, 0.013, 1, 0xfff8df, 0, 120, false)
  markings.build(std(0xffffff))
  field.uv.length = 0
  for (let i = 0; i < field.v.length; i += 3) field.uv.push(field.v[i] / 9, field.v[i + 2] / 9)
  field.build(turf)
  box(V(x, 0.06, z), 4, 0.1, 22, 0xd5b37c, 0, 400)
  for (let sign of [-1, 1]) {
    for (let i of [-1, 0, 1])
      beam(V(x + 0.095 * i, 0.11, z + sign * 10), V(x + 0.095 * i, 0.83, z + sign * 10), 0.021, 0xecd298, 85)
    box(V(x, 0.845, z + sign * 10), 0.24, 0.028, 0.036, 0xf2e9db, 0, 90)
    for (let j of [8.8, 10]) box(V(x, 0.115, z + sign * j), 3.84, 0.01, 0.055, 0xfffef1, 0, 120, false)
    for (let side of [-1, 1])
      box(V(x + side * 1.29, 0.115, z + sign * 9.9), 0.054, 0.01, 2.2, 0xfffef1, 0, 120, false)
  }
  let seatsMap = paint(
    512,
    64,
    (c, w, h) => {
      c.fillStyle = '#686868'
      c.fillRect(0, 0, w, h)
      for (let i = 0; i < 10; i++) {
        c.fillStyle = pick(['#ececec', '#fafafa', '#cccccc'])
        c.beginPath()
        c.roundRect(i * 51 + 1, 2, 48, 43, 10)
        c.fill()
        c.fillStyle = '#aaaaaa'
        c.fillRect(i * 51 + 2, 46, 46, 8)
        c.fillStyle = '#383838'
        c.fillRect(i * 51 + 14, 54, 24, 9)
      }
    },
    true,
  )
  stands.build(std(0xffffff, { map: seatsMap }), true)
  ring.build(std(0xffffff), true)
  canopy.build(std(0xffffff), true)
  for (let i of [0, 24, 48, 72]) {
    let p = pt(i, r + 2.1, 22 * k),
      yaw = atan2(x - p.x, p.z - z)
    plaque(p, yaw, 42, 4.8, label, '#114061', '#fffef5', 680)
  }
}
