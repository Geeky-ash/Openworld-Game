import {
  T,
  V,
  scene,
  mesh,
  std,
  flat,
  paint,
  textMap,
  blob,
  PI,
  tau,
  sin,
  cos,
  clamp,
  abs,
  rand,
  mix,
} from './base'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import player from '../assets/player.glb'
import man from '../assets/man-in-polo-shirt.glb'
import lady from '../assets/woman-in-summer-dress.glb'
import jogger from '../assets/woman-in-tracksuit.glb'
import shirt from '../assets/man-in-flannel-shirt.glb'
import cap from '../assets/man-in-shorts-and-cap.glb'
import coupe from '../assets/white-sports-car.glb'
import red from '../assets/red-sports-car.glb'
import silver from '../assets/silver-sedan-car.glb'
import sedan from '../assets/realistic-modern-car.glb'
import tuner from '../assets/1990s-tuner-coupe.glb'
import police from '../assets/black-and-white-police-car.glb'
const gl = new GLTFLoader()
let people, autos
export async function load() {
  let all = await Promise.all(
    [player, man, lady, jogger, shirt, cap, coupe, red, silver, sedan, tuner, police].map((u) =>
      gl.loadAsync(u),
    ),
  )
  people = all.slice(0, 6)
  autos = all.slice(6)
  for (let asset of all)
    asset.scene.traverse((m) => {
      if (m.isMesh) {
        m.frustumCulled = !m.isSkinnedMesh
        m.castShadow = m.receiveShadow = true
      }
    })
}
const part = (parent, mat, w, h, d, x, y, z, r = 0.01) => {
  let a = mesh(new RoundedBoxGeometry(w, h, d, 2, r), mat, parent)
  a.position.set(x, y, z)
  a.castShadow = true
  return a
}
const dark = std(0x12151b, { roughness: 0.37, metalness: 0.33 }),
  chrome = std(0xc8cad1, { metalness: 0.86, roughness: 0.19 })
export const carColor = { value: new T.Color(0xff4014) }
function paintCanvas() {
  return paint(384, 384, (c, w, h) => {
    c.translate(192, 192)
    const circle = (r, color) => {
      c.fillStyle = color
      c.beginPath()
      c.arc(0, 0, r, 0, tau)
      c.fill()
    }
    circle(192, '#0a0c10')
    circle(175, '#252a32')
    circle(167, '#090a0c')
    circle(136, '#484b50')
    for (let i = 0; i < 28; i++) {
      c.rotate(tau / 28)
      c.fillStyle = '#16191b'
      c.fillRect(109, 0, 11, 7)
    }
    circle(87, '#1e2027')
    for (let i = 0; i < 7; i++) {
      c.rotate(tau / 7)
      for (let s of [-1, 1]) {
        c.fillStyle = '#181b1e'
        c.beginPath()
        c.moveTo(28, 0)
        c.lineTo(176, 43 * s)
        c.lineTo(179, 22 * s)
        c.lineTo(39, -18 * s)
        c.fill()
        c.strokeStyle = '#b6b6b4'
        c.lineWidth = 5
        c.beginPath()
        c.moveTo(38, 8 * s)
        c.lineTo(169, 43 * s)
        c.stroke()
      }
    }
    circle(48, '#30343c')
    circle(34, '#111419')
    circle(22, '#c2bba5')
    circle(16, '#20252a')
    for (let j = 0; j < 5; j++) {
      c.rotate(tau / 5)
      c.fillStyle = '#babcbf'
      c.fillRect(35, -3, 7, 7)
    }
  })
}
function detail(root, model) {
  const paint = new T.MeshPhysicalMaterial({
    color: 0xffffff,
    clearcoat: 1,
    clearcoatRoughness: 0.13,
    roughness: 0.26,
    metalness: 0.3,
  })
  model.traverse((o) => {
    if (o.isMesh) {
      paint.map = o.material.map
      paint.normalMap = o.material.normalMap
      paint.normalScale.set(0.3, 0.3)
      o.material = paint
    }
  })
  paint.onBeforeCompile = (s) => {
    s.uniforms.coat = carColor
    s.fragmentShader =
      'uniform vec3 coat;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
   #include <map_fragment>
   float l=dot(diffuseColor.rgb,vec3(.27,.58,.15));
   float tint=smoothstep(.15,.4,l);
   diffuseColor.rgb=mix(vec3(.006,.012,.018)+diffuseColor.rgb*.109,coat*(.67+.53*l),tint);`,
      )
  }
  const body = part.bind(null, root)
  const rimTexture = paintCanvas()
  const rimMat = std(0xffffff, { map: rimTexture, metalness: 0.56, roughness: 0.3, side: T.DoubleSide })
  root.userData.wheels = []
  for (let side of [-1, 1]) {
    for (let z of [-1.29, 1.504]) {
      const hub = new T.Group()
      hub.position.set(1.01 * side, 0.373, z)
      root.add(hub)
      const disc = mesh(new T.CircleGeometry(0.3, 48), rimMat, hub)
      disc.rotation.y = (side * PI) / 2
      const edge = mesh(new T.TorusGeometry(0.287, 0.012, 6, 48), chrome, hub)
      edge.rotation.y = (side * PI) / 2
      root.userData.wheels.push(hub)
    }
    const lamp = body(flat(0xfffae4), 0.283, 0.021, 0.025, 0.718 * side, 0.583, -2.114)
    lamp.rotation.y = side * 0.51
    lamp.rotation.z = side * 0.06
  }
  let led = flat(0xff2821),
    glow = flat(0xff4930)
  root.userData.lamps = led
  body(dark, 0.63, 0.2, 0.048, 0, 0.48, 2.339, 0.018)
  let plate = mesh(
    new T.PlaneGeometry(0.574, 0.151),
    flat(0xffffff, { map: textMap('MH 01 MD 007', '#f6f5e7', '#131618', 428, 112) }),
    root,
  )
  plate.position.set(0, 0.48, 2.366)
  body(dark, 0.85, 0.075, 0.05, 0, 0.82, 2.302)
  body(chrome, 0.122, 0.043, 0.055, 0, 0.823, 2.307)
  for (let j of [-1, 1]) {
    const strip = (mat, w, h, z, y, off, angle = 0.24) => {
      let a = body(mat, w, h, 0.054, j * off, y, z, 0.016)
      a.rotation.y = j * angle
      return a
    }
    strip(dark, 0.633, 0.153, 2.245, 0.827, 0.603)
    for (let t of [-1, 1]) strip(led, 0.565, 0.024, 2.276, 0.823 + t * 0.042, 0.604)
    for (let x of [0.79, 0.862]) strip(glow, 0.018, 0.084, 2.274 - (x - 0.6) * 0.24, 0.825, x)
    strip(dark, 0.42, 0.185, 2.238, 0.376, 0.691, 0.33)
    for (let t of [-1, 1]) {
      let a = mesh(new T.CylinderGeometry(0.077, 0.071, 0.159, 24), chrome, root)
      a.rotation.x = PI / 2
      a.position.set(j * (0.687 + t * 0.084), 0.353, 2.246 - 0.032 * t)
      let b = mesh(new T.CircleGeometry(0.059, 22), dark, root)
      b.position.copy(a.position)
      b.position.z += 0.081
    }
    strip(dark, 0.68, 0.052, 2.18, 1.176, 0.498, 0.125)
    for (let x of [0.12, 0.28, 0.43]) body(dark, 0.028, 0.135, 0.35, x * j, 0.22, 2.138)
    body(dark, 0.097, 0.092, 1.91, 1.007 * j, 0.192, 0.08)
  }
  body(dark, 1.66, 0.054, 0.147, 0, 1.212, 2.198, 0.025)
  body(dark, 1.65, 0.065, 0.27, 0, 0.18, 2.08)
}
function extraCar(root, model, id, hero, taxi) {
  const blue = id === 4,
    sports = id === 1
  if (taxi) {
    model.traverse((o) => {
      if (o.isMesh) {
        o.material.onBeforeCompile = (s) => {
          s.vertexShader =
            'varying float altitude;\n' +
            s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\naltitude=position.y;')
          s.fragmentShader =
            'varying float altitude;\n' +
            s.fragmentShader.replace(
              '#include <map_fragment>',
              `
     #include <map_fragment>
     if(altitude>.209)diffuseColor.rgb=vec3(1.,.52,.008);
     else diffuseColor.rgb*=.028;
    `,
            )
        }
      }
    })
    part(root, flat(0xffc424), 0.43, 0.115, 0.195, 0, 1.52, -0.024, 0.042)
    const sign = mesh(
      new T.PlaneGeometry(0.35, 0.09),
      flat(0xffffff, { map: textMap('TAXI', '#ffc424', '#16150e', 192, 50) }),
      root,
    )
    sign.position.set(0, 1.52, 0.076)
  }
  let len = blue ? 4.35 / 4.55 : 1
  let led = flat(0xff2018)
  root.userData.lamps = led
  let plate = mesh(
    new T.PlaneGeometry(0.54, 0.148),
    flat(0xffffff, {
      map: textMap(hero ? 'MH 01 MD 007' : 'MH 02 NA 281', taxi ? '#ffc538' : '#eee8d8', '#171717', 320, 92),
    }),
    root,
  )
  plate.position.set(0, blue ? 0.58 : sports ? 0.52 : 0.59, len * 2.28 + 0.009)
  for (let side of [-1, 1]) {
    let band = part(
      root,
      led,
      sports ? 0.4 : 0.36,
      hero ? 0.056 : 0.042,
      0.045,
      side * (blue ? 0.695 : sports ? 0.677 : 0.614),
      blue ? 0.85 : sports ? 0.832 : 0.876,
      (blue ? 2.137 : sports ? 2.143 : 2.16) * len,
      0.016,
    )
    band.rotation.y = side * (blue ? 0.15 : 0.31)
    let lamp = part(
      root,
      flat(0xffefd0),
      0.24,
      0.036,
      0.051,
      side * 0.64,
      0.607,
      (blue ? -2.18 : sports ? -2.069 : -2.157) * len,
      0.012,
    )
    lamp.rotation.y = side * (blue ? 0.19 : 0.44)
  }
  if (!hero) return
  model.traverse((o) => {
    if (o.isMesh) {
      let mat = o.material
      mat.onBeforeCompile = (s) => {
        s.uniforms.coat = carColor
        s.fragmentShader =
          'uniform vec3 coat;\n' +
          s.fragmentShader.replace(
            '#include <map_fragment>',
            `
    #include <map_fragment>
    vec3 base=diffuseColor.rgb;
    float value=max(base.r,base.b);
    float sat=abs(base.r-base.b);
    diffuseColor.rgb=mix(base*.29,coat*min(value*1.57,1.),smoothstep(.025,.13,sat));
   `,
          )
      }
    }
  })
  let rim = std(0xffffff, { map: paintCanvas(), metalness: 0.47, roughness: 0.3, side: T.DoubleSide })
  for (let side of [-1, 1])
    for (let z of blue ? [-1.25, 1.24] : [-1.27, 1.44]) {
      let hub = new T.Group()
      root.add(hub)
      hub.position.set(side * (blue ? 1.159 : 0.96), blue ? 0.375 : 0.359, z)
      mesh(new T.CircleGeometry(0.284, 40), rim, hub).rotation.y = (side * PI) / 2
      root.userData.wheels.push(hub)
    }
}
export function car(id, hero = false, tint = 0xffffff, taxi = false) {
  let a = autos[id].scene.clone(),
    size = new T.Box3().setFromObject(a, true),
    scale = (hero && id === 0 ? 4.657 : id === 4 ? 4.35 : 4.55) / size.getSize(V()).z
  let root = new T.Group()
  root.add(a)
  scene.add(root)
  let ctr = size.getCenter(V())
  a.rotation.y = PI
  a.scale.setScalar(scale)
  a.position.set(ctr.x * scale, -size.min.y * scale + 0.009, ctr.z * scale)
  root.userData.wheels = []
  if (hero && id === 0) detail(root, a)
  else
    a.traverse((o) => {
      if (o.isMesh) {
        o.material = o.material.clone()
        o.material.color.set(tint)
        o.material.metalness = 0.22
        o.material.roughness = 0.35
      }
    })
  if (id >= 1 && id <= 4) extraCar(root, a, id, hero, taxi)
  if (id === 5) {
    let lamps = [flat(0x3879ff), flat(0xff2f24)]
    root.userData.flash = lamps
    for (let j = 0; j < 2; j++) part(root, lamps[j], 0.52, 0.143, 0.25, 0.52 * j - 0.26, 1.48, 0)
  }
  blob(root, 3.85, 6.7)
  blob(root, 3, 5.75, 0.042)
  return root
}
function gun() {
  let g = new T.Group()
  part(g, dark, 0.046, 0.06, 0.255, 0, 0.069, -0.076)
  part(g, chrome, 0.042, 0.021, 0.225, 0, 0.103, -0.07)
  part(g, dark, 0.042, 0.13, 0.057, 0, 0, 0).rotation.x = 0.23
  let barrel = mesh(new T.CylinderGeometry(0.014, 0.014, 0.23, 10), dark, g)
  barrel.position.set(0, 0.074, -0.136)
  barrel.rotation.x = PI / 2
  let clip = part(g, dark, 0.041, 0.145, 0.046, 0, -0.017, -0.123)
  return { g, clip, barrel }
}
export function person(id) {
  let asset = people[id],
    a = clone(asset.scene),
    mixer = new T.AnimationMixer(a),
    actions = {},
    root = new T.Group(),
    item
  a.rotation.y = PI
  root.add(a)
  scene.add(root)
  blob(root, 1.06, 1.06, 0.023)
  for (let clip of asset.animations) {
    let key = clip.name.toLowerCase()
    if (!id) {
      let track = clip.tracks.find((t) => t.name === 'Hips.position')
      if (track) for (let i = 0; i < track.values.length; i += 3) track.values[i + 2] = 0
    }
    let act = mixer.clipAction(clip)
    act.play()
    act.weight = key === 'idle' ? 1 : 0
    actions[key] = act
  }
  if (!id) {
    item = gun()
    root.add(item.g)
    let shoe = std(0x141921),
      sole = std(0xe0dbce)
    for (let side of ['Left', 'Right']) {
      let foot = a.getObjectByName(side + 'Foot'),
        obj = new T.Group()
      foot.add(obj)
      obj.scale.setScalar(100)
      part(obj, shoe, 0.154, 0.153, 0.343, 0, 0, 0, 0.045)
      part(obj, sole, 0.154, 0.03, 0.347, 0, -0.068, 0, 0.012)
      foot.userData.shoe = obj
      let q = foot.getWorldQuaternion(new T.Quaternion()).invert(),
        pos = foot.getWorldPosition(V())
      obj.quaternion.copy(q)
      obj.position
        .copy(V(side === 'Left' ? -0.016 : 0.016, 0.084 - pos.y, -0.054))
        .applyQuaternion(q)
        .multiplyScalar(100)
      part(obj, sole, 0.008, 0.018, 0.11, side === 'Left' ? -0.07 : 0.07, -0.01, 0.012, 0.004).rotation.x =
        0.29
    }
    a.traverse((o) => {
      if (o.isMesh && o.name === 'char1') {
        o.material = o.material.clone()
        o.material.color.set(0xe2b599)
        o.material.onBeforeCompile = (s) => {
          s.vertexShader =
            'varying float footY;\n' +
            s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfootY=position.y;')
          s.fragmentShader =
            'varying float footY;\n' +
            s.fragmentShader.replace(
              '#include <map_fragment>',
              '#include <map_fragment>\nif(footY<.115) diffuseColor.rgb=vec3(.009,.013,.018);',
            )
        }
      }
    })
  } else mixer.update(rand(0, 4))
  function animate(dt, speed, weapon = 0, pitch = 0, recoil = 0) {
    let moving = abs(speed) > 0.1,
      run = clamp((abs(speed) - 1.85) / 2.2, 0, 1)
    if (id) actions.idle.weight = moving ? 0 : 1
    actions.walk.weight = moving ? 1 - run : 0
    actions.run.weight = moving ? run : 0
    actions.walk.timeScale = moving ? clamp(abs(speed) / 1.72, 0.58, 1.55) : 0
    actions.run.timeScale = clamp(abs(speed) / 4.85, 0.84, 1.45)
    if (!id && !moving) actions.walk.time = actions.walk.getClip().duration * 0.22
    mixer.update(dt)
    if (!id) {
      const get = (n) => a.getObjectByName(n)
      if (!moving) {
        for (let side of ['Left', 'Right']) {
          let upper = get(side + 'Arm'),
            fore = get(side + 'ForeArm'),
            hand = get(side + 'Hand')
          for (let bone of [upper, fore, hand])
            bone.quaternion.copy(asset.scene.getObjectByName(bone.name).quaternion)
        }
      }
      root.updateMatrixWorld(true)

      if (!moving)
        for (let side of ['Left', 'Right']) {
          let q = get(side + 'Arm'),
            down = V(side === 'Left' ? -0.13 : 0.13, -1, 0.085)
              .normalize()
              .applyQuaternion(root.quaternion)
          let v = V(0, 1, 0).applyQuaternion(q.getWorldQuaternion(new T.Quaternion()))
          q.quaternion.premultiply(
            q.parent
              .getWorldQuaternion(new T.Quaternion())
              .invert()
              .multiply(new T.Quaternion().setFromUnitVectors(v, down))
              .multiply(q.parent.getWorldQuaternion(new T.Quaternion())),
          )
        }
      item.g.visible = weapon > 0
      if (weapon) {
        let aim = V(0, sin(pitch + recoil), -cos(pitch + recoil)).applyQuaternion(root.quaternion)
        function point(bone, v) {
          let q = bone.getWorldQuaternion(new T.Quaternion()),
            cur = V(0, 1, 0).applyQuaternion(q)
          let delta = new T.Quaternion().setFromUnitVectors(cur, v.normalize())
          bone.quaternion
            .copy(bone.parent.getWorldQuaternion(new T.Quaternion()).invert())
            .multiply(delta)
            .multiply(q)
          bone.updateMatrixWorld(true)
        }
        point(get('RightArm'), aim.clone().add(V(0, -0.22, 0)))
        point(get('RightForeArm'), aim.clone().add(V(0, 0.18, 0)))
        point(get('RightHand'), aim)
        let grip = root.worldToLocal(get('RightHand').getWorldPosition(V()))
        item.g.position.copy(grip).addScaledVector(V(0, sin(pitch), -cos(pitch)), 0.065)
        item.g.rotation.x = pitch + recoil
        item.clip.visible = weapon === 2
        item.barrel.scale.y = weapon === 2 ? 1.85 : 1
      }
    }
  }
  animate(0, 0)
  return { root, animate }
}
