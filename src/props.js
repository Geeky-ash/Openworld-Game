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
  beginProp,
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
import { lightMat, night } from './coast'
let leafMap = paint(256, 768, (c, w, h) => {
  c.fillStyle = '#96823f'
  c.fillRect(126, 0, 4, h)
  for (let j = 0; j < 65; j++)
    for (let d of [-1, 1]) {
      let y = j * 11.3,
        a = rand(0.84, 1.1) * sin(PI * (0.1 + (y / h) * 0.9)) ** 0.55
      let x = 128 + d * 117 * a,
        z = y + rand(85, 162) * a
      c.fillStyle = pick(['#687e2f', '#4d7225', '#69882f', '#8ba248', '#97a447', '#627b1a', '#556618'])
      c.beginPath()
      c.moveTo(128, y)
      c.quadraticCurveTo(x, y + 12, x, z)
      c.quadraticCurveTo(x - d * 14, y + 25, 128, y + 10)
      c.fill()
    }
})
let broadMap = paint(384, 384, (c, w, h) => {
  for (let i = 0; i < 1000; i++) {
    let a = rand(0, tau),
      r = rand(0, 172) * rand(0.7, 1),
      x = 192 + cos(a) * r,
      y = 194 + sin(a) * r
    c.fillStyle = pick(['#a3a84b', '#658235', '#46582a', '#4f7129', '#749042', '#608132'])
    c.beginPath()
    c.ellipse(x, y, rand(2, 6), rand(5, 13), a + rand(-1, 1), 0, tau)
    c.fill()
  }
})
const leaves = (map) => new T.MeshLambertMaterial({ map, side: T.DoubleSide, alphaTest: 0.36 })
let frondMat = leaves(leafMap),
  broadMat = leaves(broadMap),
  broadGeo = new T.PlaneGeometry()
let frond = new Surface()
function fp(i, side) {
  let k = i / 9
  return V(k, k * 0.66 - k * k * 0.91 - (side ? 0.084 : 0), side * 0.175)
}
for (let i = 0; i < 9; i++)
  for (let j = -1; j < 1; j++)
    frond.quad(
      fp(i, j),
      fp(i, j + 1),
      fp(i + 1, j + 1),
      fp(i + 1, j),
      0.5,
      1 / 9,
      0xffffff,
      (j + 1) * 0.5,
      i / 9,
    )
let palmGeo = frond.geometry(),
  trunkGeo = new T.CylinderGeometry(0.74, 1, 1, 9)
function palm(p, h) {
  beginProp('palm')
  let a = p.clone(),
    b = p.clone(),
    k = rand(-1.2, 1.2),
    l = rand(-1, 1)
  for (let i = 1; i <= 6; i++) {
    let t = i / 6
    b.copy(p).add(V(k * t * t, h * t, l * t))
    beam(a, b, 0.24 - 0.08 * t, 0x79654f, 405, true, undefined, trunkGeo)
    a.copy(b)
  }
  for (let i = 0; i < 19; i++) {
    let v = i / 19,
      len = rand(3.1, 4.6) * (1 - 0.35 * v)
    let rot = new T.Quaternion().setFromEuler(
      new T.Euler(rand(-0.22, 0.22), i * 2.4, rand(-0.23, 0.23) + v * 1.36 - 0.53, 'YXZ'),
    )
    stamp(
      palmGeo,
      frondMat,
      b,
      V(len, len, len),
      i < 4 ? 0xc99a66 : pick([0xd5deaf, 0xeaf395, 0xa5b77f, 0x888d5c]),
      rot,
      430,
    )
  }
  for (let i = 0; i < 5; i++)
    beam(b.clone().add(V(rand(-0.24, 0.24), -0.58, rand(-0.24, 0.24))), b, 0.16, 0x716332, 90)
  barrier(p.x, p.z, 0.22)
}
function tree(p, h) {
  beginProp('tree')
  let head = p.clone().setY(h * 0.66)
  beam(p, head, h * 0.035, 0x554734, 390, true, undefined, trunkGeo)
  for (let i = 0; i < 6; i++) {
    let top = head.clone().add(V(cos(i * 2.4) * h * 0.245, rand(0.1, h * 0.24), sin(i * 2.4) * h * 0.245))
    beam(
      head
        .clone()
        .multiplyScalar(1)
        .setY(h * 0.42),
      top,
      h * 0.015,
      0x665344,
      180,
    )
    for (let j = 0; j < 4; j++) {
      let pt = top.clone().add(V(rand(-1, 1), rand(-1, 1), rand(-1, 1)))
      stamp(
        broadGeo,
        broadMat,
        pt,
        V(h * 0.67, h * 0.64, 1),
        pick([0xb3c382, 0xd2dba5, 0xa8ae7e]),
        new T.Quaternion().setFromEuler(new T.Euler(rand(-1.2, 1.2), rand(0, 6), rand(0, 6))),
        345,
      )
    }
  }
  barrier(p.x, p.z, 0.28)
}
const metal = 0x373c3b
const haze = paint(128, 128, (c) => {
  let g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (let [d, col] of [
    [0, '#ffffffff'],
    [0.09, '#ffe9a4ae'],
    [0.28, '#ffba5c4a'],
    [0.54, '#ff963521'],
    [1, '#ffb26700'],
  ])
    g.addColorStop(d, col)
  c.fillStyle = g
  c.fillRect(0, 0, 128, 128)
})
const halo = new T.ShaderMaterial({
  uniforms: { haze: { value: haze }, night },
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
  vertexShader: `varying vec2 v;void main(){v=uv;vec4 pos=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);pos.xy+=position.xy*min(10.,5.-pos.z*.023);pos.z+=.3;gl_Position=projectionMatrix*pos;}`,
  fragmentShader: `varying vec2 v;uniform sampler2D haze;uniform float night;
 void main(){gl_FragColor=texture2D(haze,v);gl_FragColor.a*=night;
 #include <colorspace_fragment>
 }`,
})
const pool = flat(0xffd69a, { map: haze, transparent: true, depthWrite: false, blending: T.AdditiveBlending })
pool.onBeforeCompile = (s) => {
  s.uniforms.night = night
  s.fragmentShader =
    'uniform float night;\n' +
    s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a*=night*.24;')
}
const level = new T.Quaternion().setFromAxisAngle(V(1, 0, 0), -PI / 2)
function lamp(s, d, double) {
  beginProp('lamp')
  let p = route(s, d),
    h = double ? 10.6 : 6.3,
    q = p.clone().setY(h)
  beam(p, q, 0.092, metal, 465)
  beam(p, p.clone().setY(0.83), 0.19, metal, 180)
  for (let j of double ? [-1, 1] : [-1]) {
    let a = q
        .clone()
        .addScaledVector(right(p.h), j * 1.4)
        .setY(h + 0.58),
      b = a
        .clone()
        .addScaledVector(right(p.h), j * 1.24)
        .setY(h + 0.59)
    beam(q, a, 0.069, metal, 360)
    beam(a, b, 0.059, metal, 360)
    box(b, 1.24, 0.16, 0.46, metal, p.h, 485)
    stamp(broadGeo, halo, b, V(1, 1, 1), 0xffffff, 0, 750, false)
    stamp(
      broadGeo,
      pool,
      route(s, d + j * 4, double ? 0.042 : 0.19),
      V(19, 22, 1),
      0xffffff,
      level,
      350,
      false,
    )
    box(b.clone().setY(h + 0.48), 1.15, 0.09, 0.43, 0xffffff, p.h, 665, false, lightMat)
  }
  barrier(p.x, p.z, 0.14)
}
function bench(s, d) {
  beginProp('bench')
  const pt = (v, y, z = 0) => route(s + z, d + v, y)
  for (let j of [-0.87, 0.87]) {
    box(pt(0, 0.39, j), 0.65, 0.49, 0.16, 0x877866, pt(0, 0).h, 115)
    beam(pt(-0.18, 0.35, j), pt(-0.3, 1.06, j), 0.048, metal, 140)
  }
  for (let j = 0; j < 4; j++) box(pt(-0.21 + j * 0.141, 0.65), 0.124, 0.09, 2.28, 0x8b5133, pt(0, 0).h, 140)
  for (let j = 0; j < 3; j++) box(pt(-0.26, 0.79 + j * 0.12), 0.09, 0.103, 2.28, 0x925432, pt(0, 0).h, 140)
  barrier(pt(0, 0).x, pt(0, 0).z, 0.58)
}
const signs = [
  [175, 'Churchgate', 'चर्चगेट'],
  [518, 'Marine Drive', 'मरीन ड्राइव'],
  [785, 'Brabourne Stadium', 'ब्रेबॉर्न स्टेडियम'],
  [1278, 'Wankhede Stadium', 'वानखेडे स्टेडियम'],
  [1738, 'Marine Lines', 'मरीन लाइन्स'],
  [2170, 'Gymkhana Grounds', 'जिमखाना'],
  [2715, 'Girgaon Chowpatty', 'गिरगाव चौपाटी'],
  [3310, 'Malabar Hill', 'मलबार हिल'],
]
function sign(s, label, hindi) {
  const a = route(s, -12.94),
    b = route(s, -9, 6.38)
  beam(a, a.clone().setY(7.3), 0.122, 0x747776)
  for (let y of [5.8, 6.95]) beam(a.clone().setY(y), route(s, -5.05, y), 0.08, 0x70746d)
  let tex = paint(768, 224, (c, w, h) => {
    c.fillStyle = '#12614e'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#fbffec'
    c.strokeStyle = c.fillStyle
    c.lineWidth = 6
    c.strokeRect(7, 7, w - 14, h - 14)
    c.font = 'bold 64px Nirmala UI, Arial'
    c.textBaseline = 'middle'
    c.fillText(hindi, 42, 72, 578)
    c.font = 'bold 64px Arial'
    c.fillText(label, 42, 161, 582)
    c.lineWidth = 14
    c.beginPath()
    c.moveTo(685, 174)
    c.lineTo(685, 50)
    c.moveTo(647, 96)
    c.lineTo(685, 50)
    c.lineTo(723, 96)
    c.stroke()
  })
  box(b, 6.9, 2, 0.085, 0x474944, a.h)
  stamp(broadGeo, flat(0xffffff, { map: tex }), route(s - 0.062, -9, 6.38), V(6.9, 2, 1), 0xffffff, a.h, 280)
}
export function props() {
  for (let s = 13; s < end; s += 32) {
    if (!map.joins.some((j) => abs(j - s) < 11)) lamp(s, 0, true)
    lamp(s + 14, -13.12, false)
  }
  for (let s = 25; s < end; s += 41) {
    if (!map.joins.some((j) => abs(s - j) < 9)) palm(route(s, -14.1, 0.14), rand(7.6, 12))
    if (s < 2900) bench(s + 7, -22.22)
  }
  for (let s = 16; s < end; s += rand(9, 23)) {
    if (map.joins.some((v) => abs(v - s) < 12)) continue
    let p = route(s > 1593 && s < 1609 ? 1612 : s, 14.85)
    if (rand() < 0.28) palm(p, rand(8, 13))
    else tree(p, rand(5, 10))
  }
  for (let [pts, type] of map.green) {
    if (type === 'beach' || type === 'tennis') continue
    for (let [x, z] of pts.slice(0, 9)) {
      let p = V(x, 0, z)
      if (
        project(p).d > 25 &&
        rand() < 0.61 &&
        hypot(x - 605, z - 119) > 109 &&
        hypot(x - 508, z - 860) > 110
      )
        tree(p, rand(6, 13))
    }
  }
  for (let s = 2960; s < end; s += 24) palm(route(s, rand(-31, -22)), rand(8, 14))
  signs.forEach((a) => sign(...a))
  for (let s of [405, 910, 1386, 1832, 2416, 3000, 3612]) {
    for (let a of [-1, 1]) {
      let p = route(s, 13.5 * a)
      beam(p, p.clone().setY(5.7), 0.09, metal)
      box(route(s, 13.5 * a, 5.45), 0.54, 1.42, 0.42, 0x242222, p.h)
      for (let i = 0; i < 3; i++)
        beam(
          route(s - 0.18, 13.5 * a, 5.89 - i * 0.44),
          route(s - 0.26, 13.5 * a, 5.89 - i * 0.44),
          0.16,
          i == 2 ? 0x12f392 : 0x352426,
          220,
          false,
          i == 2 ? lightMat : undefined,
        )
    }
  }
  for (let s = 40; s < end; s += 7.5) {
    let p = route(s, -12.58, 0.33)
    beam(p.clone().setY(0.15), p.clone().setY(0.52), 0.08, metal, 85)
    beam(p.clone().setY(0.45), p.clone().setY(0.51), 0.085, 0xffdf75, 85)
  }
}
