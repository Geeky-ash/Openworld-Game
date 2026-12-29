let roadX, vanish, curve, unit, dist, roadY
function point(z, lane = 0) {
  const k = 23 / (23 + z),
    r = 1 - k
  return {
    x: roadX + (vanish - roadX) * r + curve * r * r + lane * unit * k,
    y: horizon + (roadY - horizon) * k,
    w: unit * k,
  }
}
function strip(a, b, l, r, col) {
  poly(col, a.x + l * a.w, a.y + 1, a.x + r * a.w, a.y + 1, b.x + r * b.w, b.y, b.x + l * b.w, b.y)
}
function cityBlock(p, id, lit) {
  c.save()
  c.translate(p.x + 2.25 * p.w, p.y)
  c.scale(p.w, p.w)
  let h = 1.46 + (id % 5) * 0.29
  rect(0, -h, 2, h, '#17153a')
  for (let i = 0.07; i < h - 0.12; i += 0.28) {
    rect(0, -h + i, 2, 0.026, i < 0.08 ? '#ff9e92' : '#504677')
    for (let j = 0.04; j < 1.5; j += 0.19)
      rect(
        j,
        -h + i + 0.05,
        0.12,
        0.13,
        (Math.round(i * 35 + j * 17) + id) % 4 === 0 ? (lit ? '#ffe499' : '#c49498') : '#302858',
      )
  }
  rect(0, -0.47, 1.3, 0.1, id % 3 ? '#ce3369' : '#409eac')
  rect(0, -0.37, 1.3, 0.35, '#100e29')
  if (id % 2 === 0) c.drawImage(palm, -0.85, -2.1, 1.5, 2.1)
  c.restore()
}
function lamp(p, side, lit) {
  let x = p.x + side * p.w * 1.82,
    y = p.y,
    w = p.w,
    top = y - w * 1.84
  stroke(
    '#0d1027',
    Math.max(0.7, w * 0.027),
    x,
    y,
    x,
    top + w * 0.18,
    x - side * w * 0.17,
    top,
    x - side * w * 0.45,
    top,
  )
  if (w > 7) {
    let lx = x - side * w * 0.38
    let col = lit ? gold : '#ffae99'
    glow(lx, top, w * 0.24, col + '77')
    rect(lx - w * 0.095, top, w * 0.19, w * 0.023, '#fffacb')
    if (lit) rect(x - w * 0.13, y, w * 0.26, w * 0.51, grad(y, y + w * 0.51, '#ffa47352', '#ffa47300'))
  }
}
function drawWorld(s, t, menu) {
  dist = menu ? t * 5 : s.z
  let narrow = W < 800
  roadX = menu ? W * (narrow ? 0.53 : 0.712) : W / 2
  vanish = menu ? W * 0.68 : W / 2
  unit = menu ? Math.min(420, W * 0.43) : Math.min(W * 0.285, 295)
  roadY = menu ? 770 : narrow ? 734 : innerHeight < 540 ? 716 : 770
  curve = (menu ? 0.04 : Math.sin(dist * 0.008) * 0.105 + Math.sin(dist * 0.018) * 0.045) * Math.min(W, 1700)
  c.drawImage(sky, -200 + curve * 0.43, 0)
  // Banked districts trace the illuminated necklace across the bay.
  const count = menu ? 6 : s.lit
  for (let i = 0; i < count * 12; i++) {
    let f = i / 72,
      x = W * (0.493 - 0.48 * f),
      y = horizon + 3 + f * f * 33
    glow(x, y, 15 + f * 12, '#ff9c37aa')
    disk(x, y, 2 + 2 * f, '#ffeda4')
    for (let k = 0; k < 4; k++)
      rect(x - 2 + Math.sin(t * 4 + k + i) * 3, y + 6 + k * 6, 5 + f * 5, 1.6, '#ffbe5888')
  }
  let far = point(492)
  rect(far.x + far.w * 1.7, horizon, W, 500, ink)
  // Draw narrow slices back to front, with the road paint fixed in world space.
  let b = far
  for (let i = 246; i >= -4; i -= i > 80 ? 6 : i > 40 ? 3 : 1) {
    let z = i * 2 - (dist % 2),
      a = point(z),
      n = i + Math.floor(dist / 2)
    strip(a, b, -2.1, 2.24, '#393157')
    strip(a, b, -1.65, 1.65, n % 2 ? '#1a1835' : '#1b1937')
    for (let side of [-1, 1]) {
      strip(a, b, side * 1.65, side * 1.8, i > 40 ? '#8d6461' : n % 2 ? '#ffaf49' : '#100e25')
      strip(a, b, side * 1.54, side * 1.56, '#ffd191')
      if (n % 5 < 2 || i > 80) strip(a, b, side * 0.488, side * 0.512, '#e8dffc')
      if (n % 5 === 0 && i <= 40) strip(a, b, side * 1.55, side * 1.585, ice)
    }
    for (let lane of [-1, 0, 1]) {
      strip(a, b, lane - 0.29, lane - 0.15, '#08091b33')
      strip(a, b, lane + 0.15, lane + 0.29, '#08091b33')
    }
    strip(a, b, -2.12, -2.03, '#c77587')
    b = a
  }
  for (let i = 24; i >= 0; i--) {
    let n = Math.floor(dist / 18) + i,
      z = 18 * i - (dist % 18)
    if (z < -7) continue
    const p = point(z),
      lit = menu || n % 6 < s.lit
    cityBlock(p, n, lit)
    if (n % 3 === 1) c.drawImage(palm, p.x - 2.64 * p.w, p.y - 2.14 * p.w, p.w * 1.48, p.w * 2.14)
    lamp(p, -1, lit)
    lamp(p, 1, lit)
  }
  if (menu) {
    car(roadX, roadY, Math.min(W * 0.39, 540), 0, -0.025)
    return
  }
  for (let j = s.objects.length - 1; j >= 0; j--) {
    const o = s.objects[j],
      z = o.z - s.z
    if (o.done || z > 285 || z < -3) continue
    // Slower traffic converges on the same crossing point as the lane markers.
    const traffic = typeof o.id === 'number'
    let { x, y, w } = point(traffic ? z * 0.82 : z, o.lane)
    if (o.id === 'gem') {
      let cy = y - w * (0.32 + 0.04 * Math.sin(t * 4 + o.z)),
        r = w * 0.14
      glow(x, cy, w * 0.4, '#00ffff95')
      poly(ice, x - r, cy, x, cy - r * 1.35, x + r, cy, x, cy + r * 1.35)
      poly('#036582', x - r * 0.56, cy, x, cy - r * 0.84, x + r * 0.56, cy, x, cy + r * 0.84)
      poly('#fff', x - r * 0.33, cy, x, cy - r * 0.55, x + r * 0.33, cy, x, cy + r * 0.55)
      rect(x - r, y, r * 2, w * 0.024, ice)
    } else if (o.id === 'gate') {
      let col = s.charge === 2 ? gold : ice
      rect(x - w * 0.46, y - w * 1.07, w * 0.92, w * 1.07, grad(y - w * 1.07, y, col + '88', col + '09'))
      for (let line of [0.084, 0.043, 0.01])
        stroke(
          line === 0.084 ? ink : line === 0.043 ? col : '#ffffff',
          w * line,
          x - w * 0.46,
          y,
          x - w * 0.46,
          y - 0.95 * w,
          x - w * 0.32,
          y - 1.09 * w,
          x + w * 0.32,
          y - 1.09 * w,
          x + w * 0.46,
          y - 0.95 * w,
          x + w * 0.46,
          y,
        )
      if (w > 18) {
        c.font = w * 0.144 + 'px F'
        c.textAlign = 'center'
        c.fillStyle = col
        c.fillText(s.charge === 2 ? 'LIGHT UP' : s.charge + ' / 2', x, y - w * 1.17)
      }
    } else car(x, y, w * 0.69, o.id)
  }
  const player = point(0, s.lane)
  car(player.x, player.y, player.w * 0.73, 0, (s.target - s.lane) * 0.065)
  if (s.boost > 0)
    for (let i = 0; i < 16; i++) {
      let x = W * (i % 2 ? 1 : 0),
        y = horizon + ((i * 89 + t * 610) % 540)
      stroke('#80fff799', 2, x, y, x + (W / 2 - x) * 0.11, y - (y - horizon) * 0.11)
    }
  if (s.lit >= 3 && s.lit <= 4) {
    // A short monsoon shower across Wankhede and Marine Lines.
    rect(0, 0, W, H, '#14245836')
    for (let i = 0; i < 95; i++) {
      const y = (i * 197 + t * (1120 + i * 6)) % 920,
        x = (i * 433 + W - y * 0.22) % W
      stroke('#c4efff55', 1.6, x, y, x - 5, y + 23)
    }
  }
  if (s.flash > 0) rect(0, 0, W, H, 'rgba(250,48,71,' + s.flash + ')')
  for (let p of s.sparks) rect(p.x, p.y, p.life * 12, p.life * 9, p.color)
}
