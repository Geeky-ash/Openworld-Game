// All illustrations are generated here. Cache the detailed skyline and cars.
const canvas = document.querySelector('#view'),
  ctx = canvas.getContext('2d', { alpha: false })
let c = ctx,
  W,
  H = 900,
  horizon,
  sky,
  scale
const ice = '#61fff5',
  pink = '#ff3669',
  gold = '#ffcc56',
  ink = '#080921',
  tau = Math.PI * 2
function rect(x, y, w, h, color) {
  c.fillStyle = color
  c.fillRect(x, y, w, h)
}
function poly(color, ...points) {
  c.fillStyle = color
  c.beginPath()
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
  c.closePath()
  c.fill()
}
function stroke(color, width, ...p) {
  c.strokeStyle = color
  c.lineWidth = width
  c.beginPath()
  for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1])
  c.stroke()
}
function disk(x, y, r, color) {
  c.fillStyle = color
  c.beginPath()
  c.arc(x, y, r, 0, tau)
  c.fill()
}
function grad(y, end, ...colors) {
  let g = c.createLinearGradient(0, y, 0, end)
  colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col))
  return g
}
function glow(x, y, r, color) {
  let g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, color)
  g.addColorStop(1, color.slice(0, 7) + '00')
  rect(x - r, y - r, 2 * r, 2 * r, g)
}
function cache(w, h, fn) {
  let pic = document.createElement('canvas')
  pic.width = Math.ceil(w)
  pic.height = Math.ceil(h)
  let old = c
  c = pic.getContext('2d')
  fn()
  c = old
  return pic
}
function resize() {
  scale = Math.min(devicePixelRatio, 1.65, 1800 / innerWidth, 1300 / innerHeight)
  canvas.width = innerWidth * scale
  canvas.height = innerHeight * scale
  W = (H * canvas.width) / canvas.height
  horizon = W < 800 ? 435 : 350
  ctx.setTransform(canvas.height / H, 0, 0, canvas.height / H, 0, 0)
  sky = cache(W + 400, H, skyline)
}
function skyline() {
  let seed = 83
  const rnd = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
  const w = W + 400,
    y = horizon,
    mx = W * 0.34 + 200,
    my = y - 144
  rect(0, 0, w, H, grad(0, y, '#080830', '#292066', '#75347f', '#f45a84', '#ffac65'))
  for (let i = 0; i < 280; i++) disk(rnd() * w, rnd() * (y - 92), rnd() * 1.3, '#ffe4e188')
  glow(mx, my, 240, '#ff70507a')
  disk(mx, my, 74, grad(my - 75, my + 70, '#fff7b1', '#ffbe5b', '#ff5882'))
  for (let j = 0; j < 7; j++) rect(mx - 78, my + j * 10, 156, 1 + j * 0.9, '#bc4771')
  for (let j = 0; j < 42; j++)
    rect(rnd() * w, y - 180 + rnd() * 141, 20 + rnd() * 220, 1 + rnd() * 3, '#ffd5a327')
  for (let layer = 0; layer < 3; layer++) {
    for (let x = 0; x < w;) {
      let bw = 14 + rnd() * (19 + layer * 13),
        h = (30 + rnd() ** 3 * 141) * (1 - 0.24 * layer) * (0.28 + 0.72 * Math.min(1, Math.abs(mx - x) / 240))
      const color = ['#7e3d75', '#42285e', '#171636'][layer]
      rect(x, y - h, bw, h + 1, color)
      if (rnd() < 0.42) {
        rect(x + 4, y - h - 7, bw * 0.6, 9, color)
        rect(x + 6, y - h - 20, 1, 15, color)
        disk(x + 6, y - h - 20, 1.6, '#ff9988')
      }
      for (let b = 4; b < bw - 3; b += 6)
        for (let a = 5; a < h; a += 7)
          if (rnd() < 0.38) rect(x + b, y - a, 3, 2, rnd() < 0.55 ? '#ffc485aa' : '#aa9decaa')
      x += bw + 1
    }
  }
  rect(0, y, w, H - y, grad(y, 640, '#583773', '#181a46', '#090e27'))
  for (let x = 0; x < w; x += 13) {
    const col = rnd() < 0.7 ? '#ffd68b' : '#ff8f62'
    glow(x, y, 13, '#ff8743aa')
    disk(x, y, 2, col)
    for (let i = 0; i < 17; i++) {
      let d = rnd() ** 2 * 220
      rect(x + d * (rnd() - 0.5) * 0.14, y + d, rnd() * 8 + 1, 1 + rnd() * 2, col + '66')
    }
  }
  for (let i = 0; i < 2000; i++)
    rect(w * rnd(), y + 1 + rnd() * 340, 3 + rnd() * 36, 1 + rnd() * 2, '#10103269')
}
function carSprite(body, taxi = false) {
  return cache(560, 310, () => {
    c.translate(280, 0)
    const bodyPaint = grad(100, 265, '#ffdfba', body, body, '#481939')
    for (let s of [-1, 1]) {
      rect(s * 192 - 42, 198, 84, 96, '#060518')
      poly('#100b25', s * 153, 114, s * 228, 77, s * 250, 83, s * 247, 103, s * 172, 123)
      stroke(body, 6, s * 206, 85, s * 246, 81)
    }
    poly(
      bodyPaint,
      -231,
      137,
      -176,
      109,
      -126,
      37,
      -89,
      26,
      89,
      26,
      126,
      37,
      176,
      109,
      231,
      137,
      241,
      212,
      225,
      265,
      -225,
      265,
      -241,
      212,
    )
    poly(
      grad(33, 117, '#ff8295', '#59326d', '#160e30', '#312458'),
      -159,
      106,
      -117,
      42,
      -89,
      36,
      89,
      36,
      117,
      42,
      159,
      106,
    )
    poly('#211a43', -106, 41, -35, 38, -111, 106, -148, 106)
    poly('#9e6aa478', 30, 39, 58, 39, -17, 105, -60, 105)
    for (let i = 0; i < 6; i++) rect(-103 - i * 6, 53 + i * 9, 206 + i * 12, 1, '#ff9caf45')
    if (taxi) {
      rect(-46, 4, 92, 23, '#ffd649')
      c.font = 'bold 21px sans-serif'
      c.fillStyle = ink
      c.fillText('TAXI', -24, 23)
    } else {
      poly(ink, -223, 112, 223, 112, 208, 125, -208, 125)
      rect(-217, 111, 434, 4, '#ffbfc4')
      for (let s of [-1, 1]) rect(144 * s - 7, 122, 14, 18, ink)
    }
    poly('#170d29', -232, 163, -163, 154, 0, 164, 163, 154, 232, 163, 225, 207, 0, 218, -225, 207)
    poly(
      '#0c0920',
      -222,
      231,
      -116,
      239,
      -88,
      213,
      88,
      213,
      116,
      239,
      222,
      231,
      223,
      267,
      134,
      278,
      -134,
      278,
      -223,
      267,
    )
    for (let s of [-1, 1]) {
      poly('#ffffff75', s * 228, 137, s * 181, 112, s * 151, 140, s * 62, 149)
      stroke('#ff345d', 17, s * 215, 175, s * 126, 175, s * 84, 185, s * 44, 185)
      stroke('#fff1c3', 6, s * 215, 174, s * 126, 174, s * 84, 184, s * 44, 184)
      stroke(pink, 4, s * 211, 192, s * 128, 192, s * 103, 199)
      for (let x of [148, 184]) {
        disk(s * x, 253, 15, '#8e86a1')
        disk(s * x, 253, 12, '#080820')
      }
      glow(s * 158, 179, 82, '#ff104888')
      stroke(body, 5, s * 217, 268, s * 121, 274, s * 94, 264)
    }
    rect(-54, 220, 108, 31, taxi ? gold : '#ffeacc')
    c.fillStyle = ink
    c.font = 'bold 19px sans-serif'
    c.textAlign = 'center'
    c.fillText(taxi ? 'MH 01 TX' : 'MH 01 MR', 0, 243)
    poly('#ffc381', -19, 180, 0, 185, 19, 180, 0, 196)
  })
}
const cars = [carSprite('#ff4059'), carSprite('#ffb120', true), carSprite('#47cad5'), carSprite('#a580ff')]
const palm = cache(370, 500, () => {
  poly('#0b0b25', 164, 500, 177, 307, 206, 131, 213, 133, 197, 317, 194, 500)
  for (let i = 0; i < 10; i++) {
    let dx = (i % 2 ? 1 : -1) * (35 + i * 14),
      dy = 16 + Math.sin(i * 2.4) * 94
    for (let j = 0; j < 18; j++) {
      let t = j / 18,
        x = 207 + dx * t,
        y = 135 + dy * t - Math.sin(t * Math.PI) * 65
      poly('#0c0a26', x, y, x + dx * 0.1, y + dy * 0.05, x + dx * 0.12, y + 46 * (1 - t) + 11)
    }
  }
})
function car(x, y, w, id, lean = 0) {
  c.save()
  c.translate(x, y)
  c.rotate(lean)
  c.scale(w / 480, w / 480)
  c.fillStyle = '#050318dc'
  c.beginPath()
  c.ellipse(0, -6, 257, 28, 0, 0, tau)
  c.fill()
  for (let s of [-1, 1]) rect(160 * s - 41, 1, 82, 125, grad(0, 125, '#ff234d80', '#ff234d00'))
  c.drawImage(cars[id], -280, -292)
  c.restore()
}
resize()
addEventListener('resize', resize)
