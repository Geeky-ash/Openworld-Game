import { hedge, waterfront, fly } from './details'
import {
  T,
  V,
  map,
  scene,
  camera,
  mesh,
  flat,
  std,
  paint,
  Surface,
  stamp,
  box,
  beam,
  barrier,
  route,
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
import skyURL from '../assets/sky.jpg'
import tarURL from '../assets/asphalt_02_diff.jpg'
import bumpURL from '../assets/asphalt_02_nor_gl.jpg'
import paveURL from '../assets/concrete_pavement_02_diff.jpg'
import sandURL from '../assets/coast_sand_02_diff.jpg'
import cementURL from '../assets/concrete_wall_004_diff.jpg'
import grassURL from '../assets/grass.jpg'
import tileURL from '../assets/brick_pavement_02_diff.jpg'
const loader = new T.TextureLoader(new T.LoadingManager())
function tex(url, linear = false) {
  let m = loader.load(url)
  m.wrapT = m.wrapS = T.RepeatWrapping
  m.anisotropy = 8
  if (!linear) m.colorSpace = T.SRGBColorSpace
  return m
}
const sky = tex(skyURL),
  sun = new T.DirectionalLight(),
  hemi = new T.HemisphereLight(),
  sunDir = V(-0.81, 0.18, -0.56).normalize()
export const night = { value: 0 },
  lightMat = flat(0xfff7d8),
  turf = std(0x9cbb72, { map: tex(grassURL) }),
  cement = std(0xf1e9de, { map: tex(cementURL) }),
  clock = { value: 0 }
export function sunlight(on) {
  night.value = on ? 1 : 0
  hemi.color.set(on ? 0x739acb : 0xfffaff)
  hemi.groundColor.set(on ? 0x32244a : 0xab9e9a)
  hemi.intensity = on ? 0.63 : 1.52
  sun.color.set(on ? 0x99c8ff : 0xffdaaa)
  sun.intensity = on ? 0.72 : 3.15
  scene.fog = new T.FogExp2(on ? 0x253154 : 0xe8d4bf, on ? 0.00165 : 0.00118)
  scene.environmentIntensity = on ? 0.3 : 1.05
  lightMat.color.set(on ? 0xffd37a : 0xfff6e5)
}
export function lightFrame(p, time) {
  clock.value = time
  fly(time, night.value)
  sun.target.position.copy(p)
  sun.position.copy(p).add(V(-55, 44, -38))
}
function ocean() {
  scene.add(hemi, sun, sun.target)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { top: 46, bottom: -46, left: -46, right: 46, near: 1, far: 180 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias = -0.00026
  sun.shadow.normalBias = 0.025
  sunlight(false)
  sky.wrapS = T.RepeatWrapping
  // Keep the 4K sky for the horizon, but filter reflections from a smaller
  // source to avoid two 3K x 4K floating-point render targets at startup.
  const reflections = paint(1024, 512, () => {})
  reflections.mapping = T.EquirectangularReflectionMapping
  function updateReflections() {
    reflections.image.getContext('2d').drawImage(sky.image, 0, 0, 1024, 512)
    reflections.needsUpdate = true
    scene.environment = reflections
  }
  if (sky.image) updateReflections()
  else
    loader.manager.onLoad = () => {
      if (sky.image) updateReflections()
      loader.manager.onLoad = undefined
    }
  const uniforms = { pic: { value: sky }, time: clock, night, sun: { value: sunDir } }
  const code = `
 varying vec3 vPos;
 uniform sampler2D pic;
 uniform float time,night;
 uniform vec3 sun;
 vec3 atmosphere(vec3 r){
  float elevation=asin(clamp(r.y,-1.,1.));
  vec2 uv=vec2(atan(r.z,r.x)*.159155+.504, .5+(elevation-.081)*.3183);
  vec3 cloud=texture2D(pic,uv).rgb;
  float glare=max(0.,dot(sun,r));
  vec3 sky=mix(vec3(.84,.67,.53),cloud*vec3(1.12,1.03,1.03),smoothstep(-.08,.22,elevation));
  sky+=vec3(1.,.47,.11)*(.34*pow(glare,8.)+.53*pow(glare,130.)+2.*smoothstep(.99974,.99988,glare));
  vec3 dusk=mix(vec3(.018,.031,.085),cloud*vec3(.027,.036,.085),smoothstep(-.12,.5,elevation));
  dusk+=vec3(.55,.75,1.)*(.14*pow(glare,170.)+smoothstep(.99981,.99988,glare));
  return mix(sky,dusk,night);
 }`
  const vertexShader = `varying vec3 vPos;void main(){vec4 p=modelMatrix*vec4(position,1.);vPos=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`
  const sphere = mesh(
    new T.SphereGeometry(3980, 48, 24),
    new T.ShaderMaterial({
      uniforms,
      vertexShader,
      depthWrite: false,
      side: T.BackSide,
      fragmentShader:
        code +
        `
 void main(){gl_FragColor=vec4(atmosphere(normalize(vPos-cameraPosition)),1.);
 #include <colorspace_fragment>
 }`,
    }),
  )
  sphere.renderOrder = -99
  sphere.onBeforeRender = () => {
    sphere.position.copy(camera.position)
    sphere.updateMatrixWorld()
  }
  const sea = mesh(
    new T.PlaneGeometry(8000, 8000),
    new T.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader:
        code +
        `
 float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
 float noise(vec2 p){vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+vec2(1)),f.x),f.y);}
 float waves(vec2 p){
  vec2 q=p*vec2(1.,.38);
  float a=noise(q+vec2(-time*.54,time*.15));
  a+=noise(q*2.7+time*.67)*.48+noise(q*6.3-time*.96)*.24+noise(p*13.+time)*.09;
  return a;
 }
 void main(){
  vec3 ray=normalize(vPos-cameraPosition);float d=distance(vPos,cameraPosition);
  vec2 p=vPos.xz*.62;float h=waves(p);
  vec3 n=normalize(vec3(h-waves(p+vec2(.084,0)),1.,h-waves(p+vec2(0,.094))));
  vec3 r=reflect(ray,n);float f=pow(1.-clamp(dot(-ray,n),0.,1.),4.);
  vec3 col=mix(vec3(.011,.12,.146)*(.34+.72*h)*(1.-night*.87),atmosphere(r),.15+f*.45);
  col+=vec3(1.,.72,.35)*pow(max(dot(sun,r),0.),650.)*2.1*(1.-night*.9);
  col=mix(col,atmosphere(vec3(ray.x,0.,ray.z))*.89,smoothstep(55.,1450.,d));
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
 }`,
    }),
  )
  sea.rotation.x = -PI / 2
  sea.position.y = -1.7
}
export const asphalt = std(0xaaaeb5, {
  map: tex(tarURL),
  normalMap: tex(bumpURL, true),
  normalScale: new T.Vector2(0.32, 0.32),
  roughness: 0.76,
})
const paving = std(0xffffff, { map: tex(paveURL) }),
  sand = std(0xffdfa3, { map: tex(sandURL) }),
  tiles = std(0xead2c0, { map: tex(tileURL) })
export const beach = (s) => clamp((s - 2900) / 900, 0, 1) * 150
export function shore(s) {
  return -24.4 - beach(s)
}
function pavingStrip(surf, s, t, x1, x2, y1, y2, col, scale = 6) {
  surf.quad(
    route(s, x1, y1),
    route(s, x2, y2),
    route(t, x2, y2),
    route(t, x1, y1),
    hypot(x1 - x2, y1 - y2) / scale,
    (t - s) / scale,
    col,
    0,
    s / scale,
  )
}
function tpGeometry() {
  const m = new Surface()
  for (let j = 0; j < 4; j++) {
    let axis = j === 0 ? V(0, 1, 0) : V(sin((j * tau) / 3) * 0.9428, -0.333, cos((j * tau) / 3) * 0.9428)
    let u = axis
        .clone()
        .cross(V(1, 0, 0))
        .normalize(),
      v = axis.clone().cross(u)
    let ring = (i, r, h) =>
      axis
        .clone()
        .multiplyScalar(h)
        .addScaledVector(u, r * cos((i * tau) / 7))
        .addScaledVector(v, r * sin((i * tau) / 7))
    for (let i = 0; i < 7; i++) {
      m.quad(
        ring(i, 0.415, -0.13),
        ring(i + 1, 0.415, -0.13),
        ring(i + 1, 0.265, 1.15),
        ring(i, 0.265, 1.15),
        0.6,
        1,
      )
      m.quad(ring(i, 0.265, 1.15), ring(i + 1, 0.265, 1.15), ring(i + 1, 0.22, 1.19), ring(i, 0.22, 1.19))
      m.quad(
        ring(i, 0.22, 1.19),
        ring(i + 1, 0.22, 1.19),
        axis.clone().multiplyScalar(1.19),
        axis.clone().multiplyScalar(1.19),
      )
    }
  }
  return m.geometry()
}
export function coast() {
  ocean()
  let land = new Surface(),
    prom = new Surface(),
    kerb = new Surface(),
    seaWall = new Surface(),
    tar = new Surface(),
    small = new Surface(),
    painted = new Surface(),
    grn = new Surface(),
    beachSand = new Surface(),
    walk = new Surface(),
    hill = new Surface()
  let pts = []
  for (let s = 0; s <= end; s += 6) {
    let p = route(s, -23.9)
    pts.push([p.x, p.z])
  }
  land.floor(
    [...pts, [-830, -2150], [1950, -2150], [1950, 1980], [240, 1980], [-194, 1635]],
    -0.12,
    7,
    0xcac3b3,
  )
  land.build(paving)
  hill.floor(
    [...map.hill.slice(0, 48), [-920, -1940], [-820, -2200], [-3800, -2200], [-3700, 60]],
    -1,
    70,
    0x62775b,
  )
  hill.build(turf)
  const tp = tpGeometry(),
    stone = std(0xebe5dc, { map: cement.map, side: T.DoubleSide })
  for (let s = 0; s < end; s += 6) {
    let t = min(s + 6, end)
    let strip = (...args) => pavingStrip(args[0], s, t, ...args.slice(1))
    // Tint the two wheel tracks per lane without a second road layer.
    for (const side of [-1, 1]) {
      let prev = 0
      for (const lane of [2.82, 6.46, 10.04]) {
        for (const offset of [-1.08, -0.58, 0.58, 1.08]) {
          const edge = lane + offset
          const a = side > 0 ? prev : -edge,
            b = side > 0 ? edge : -prev
          tar.quad(
            route(s, a),
            route(s, b),
            route(t, b),
            route(t, a),
            (b - a) / 7,
            (t - s) / 7,
            offset === -0.58 || offset === 1.08 ? 0xebe9e8 : 0xffffff,
            (a + 12.35) / 7,
            s / 7,
          )
          prev = edge
        }
      }
      const a = side > 0 ? prev : -12.35,
        b = side > 0 ? 12.35 : -prev
      tar.quad(
        route(s, a),
        route(s, b),
        route(t, b),
        route(t, a),
        (b - a) / 7,
        (t - s) / 7,
        0xffffff,
        (a + 12.35) / 7,
        s / 7,
      )
    }
    strip(prom, -23.65, -12.35, 0.16, 0.16, 0xfff6ed, 4)
    if (s < 2910) {
      for (const d of [-23.12, -15.18]) {
        strip(kerb, d, d + 0.18, 0.168, 0.168, 0x48585a)
        strip(kerb, d + 0.23, d + 0.29, 0.168, 0.168, 0xe6bf86)
      }
      pavingStrip(kerb, s, s + 0.03, -24.45, -23.57, 0.886, 0.886, 0x685e55)
    }
    strip(walk, 12.35, 17.3, 0.095, 0.095, 0xfff6ed, 4)
    strip(kerb, -12.35, -12.35, 0, 0.16, 0xfaf6e7)
    strip(kerb, -12.75, -12.35, 0.168, 0.168, 0xe0e0dc)
    if (s < 2910) {
      strip(seaWall, -24.45, -24.45, -2, 0.83, 0x74716a)
      strip(seaWall, -24.45, -23.64, 0.83, 0.83, 0xfff3e6)
      strip(seaWall, -23.64, -23.64, 0.83, 0.14, 0xa59888)
      strip(seaWall, -23.57, -23.57, 0.78, 0.88, 0xece5d5)
      strip(seaWall, -24.45, -23.57, 0.88, 0.88, 0xf1ebe2)
      strip(seaWall, -24.45, -23.57, 0.78, 0.78, 0x928375)
      for (let j = 0; j < 12; j++) {
        let r = j % 3,
          p = route(
            s + floor(j / 3) * 1.5 + rand(-0.32, 0.32),
            -25.45 - r * 1.44 + rand(-0.32, 0.32),
            -0.46 - 0.53 * r + rand(-0.24, 0.22),
          )
        let l = rand(0.9, 1.28)
        stamp(
          tp,
          stone,
          p,
          V(l, l, l),
          pick([0xbeb8ac, 0x8e887e, 0xd9d6c3, 0xa59d8c]),
          new T.Quaternion().setFromEuler(new T.Euler(rand(-1, 1), rand(0, 6), rand(0, 2))),
          185,
        )
      }
    } else {
      beachSand.quad(
        route(s, shore(s) - 12, -2),
        route(s, -21, 0.14),
        route(t, -21, 0.14),
        route(t, shore(t) - 12, -2),
        abs(shore(s)) / 7,
        6 / 7,
        0xffffff,
        0,
        s / 7,
      )
    }
    let gap = map.joins.some((v) => abs(v - s - 3) < 9) || s < 30 || s > end - 36
    if (!gap) {
      strip(kerb, -0.73, 0.73, 0.245, 0.245, 0xb5ab92)
      for (let j = 0; j < 6; j++)
        for (let d of [-0.73, 0.73])
          pavingStrip(kerb, s + j, s + j + 1, d, d, 0, 0.25, j % 2 ? 0xfac047 : 0x1a1d23)
      for (let j = 0; j < 3; j++) {
        let p = route(s + 1 + j * 2, 0, 0.42)
        hedge(p, pick([0x758c39, 0x5e7937, 0x889d42]))
      }
    }
    for (let side of [-1, 1]) {
      for (let d of [4.7, 8.45])
        pavingStrip(painted, s, s + 2.65, d * side - 0.073, d * side + 0.073, 0.013, 0.013, 0xece7dc)
      if (!gap) strip(painted, side * 1.04, side * 1.16, 0.012, 0.012, 0xefe0a3)
      if (!gap || side < 0) strip(painted, side * 11.72, side * 11.89, 0.012, 0.012, 0xf7f4d8)
    }
  }
  for (let s of map.joins)
    if (s > 50 && s < end - 55)
      for (let j = -11; j < 12; j++)
        pavingStrip(painted, s - 1.5, s + 1.5, j + 0.15, j + 0.67, 0.015, 0.015, 0xe4e1d7)
  for (let [arr, w] of map.roads) {
    for (let j = 1; j < arr.length; j++) {
      let [x, z] = arr[j - 1],
        [x2, z2] = arr[j],
        h = atan2(x2 - x, z - z2),
        d = right(h).multiplyScalar(w * 0.5)
      let a = V(x, -0.03, z).addScaledVector(dir(h), -1.1),
        b = V(x2, -0.03, z2).addScaledVector(dir(h), 1.1)
      small.quad(
        a.clone().sub(d),
        a.clone().add(d),
        b.clone().add(d),
        b.clone().sub(d),
        w / 6,
        a.distanceTo(b) / 6,
        0xededed,
      )
    }
  }
  for (let [p, type] of map.green) if (type != 'beach') grn.floor(p, -0.07, 12, 0xacc788)
  waterfront()
  tar.build(asphalt)
  small.build(asphalt)
  prom.build(paving)
  walk.build(tiles)
  kerb.build(std(0xffffff))
  seaWall.build(cement, true)
  painted.build(std(0xffffff))
  grn.build(turf)
  beachSand.build(sand)
}
