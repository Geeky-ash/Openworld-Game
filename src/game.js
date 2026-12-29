import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { repair } from './impact'
import { buildLot, closest } from './motors'
import { scenery } from './scenery'
import { pets } from './animals'
import { jump } from './leonard'
import { practice } from './practice'
import { T, V, scene, camera, flush, cull, dist, clamp, abs, PI, max, min, right, route } from './base'
import { load, carColor } from './models'
import { coast, sunlight, lightFrame, night } from './coast'
import { city } from './city'
import { props } from './props'
import {
  setup,
  g,
  keys,
  down,
  persist,
  spawn,
  toast,
  toggleCar,
  visitLot,
  returnCar,
  rescue,
  selectCar,
  race,
  cancel,
  startJob,
  tour,
  entrance,
  enterPitch,
  returnToCar,
  places,
  paints,
  reload,
  shoot,
  frame,
  view,
  playerPos,
} from './play'
import { hud, show } from './overlay'
import { effect, audio, unlock } from './audio'
const canvas = document.querySelector('#view'),
  ui = document.querySelector('#ui')
let renderer,
  dirty = true,
  historyStack = [],
  ready = false,
  last = 0,
  refresh = 0,
  locked = false
function resize() {
  let h = innerHeight,
    w = innerWidth,
    q = g.save.quality
  renderer.shadowMap.enabled = q !== 0
  renderer.shadowMap.autoUpdate = q === 2 || location.hash.startsWith('#training')
  renderer.shadowMap.needsUpdate = true
  renderer.setPixelRatio(min(devicePixelRatio, [0.76, 1, 1.5][q], [810, 1080, 1440][q] / h))
  renderer.setSize(w, h, false)
  camera.aspect = w / h
  camera.updateProjectionMatrix()
  dirty = true
}
function menu(id, returning = false) {
  if (!id || ['pause', 'home', 'result'].includes(id)) historyStack = []
  else if (!returning && id !== g.menu) historyStack.push(g.menu)
  if (id) {
    keys.clear()
    g.firing = false
    g.aim = false
    if (document.pointerLockElement) document.exitPointerLock()
  }
  g.menu = id
  show()
  dirty = true
  audio(g)
}
function resume() {
  g.started = true
  menu(null)
  canvas.focus()
  if (!g.driving) lock()
}
function lock() {
  if (document.pointerLockElement || !canvas.requestPointerLock) return
  try {
    canvas.requestPointerLock()?.catch(() => {})
  } catch {}
}
function action(act) {
  if (!ready) return
  unlock(g.save.sound)
  effect('click')
  if (act === 'training') {
    location.hash = 'training'
    location.reload()
    return
  }
  if (act === 'free') {
    cancel()
    spawn()
    if (!entrance()) toast('Explore Marine Drive  /  Stop and press F to walk', 4)
    resume()
  } else if (act === 'back') {
    const target = historyStack.pop()
    if (target) menu(target, true)
    else resume()
  } else if (act === 'home') {
    cancel()
    g.started = false
    spawn()
    g.auto.position.copy(route(1584, -8.12, 0.018))
    frame(0.001)
    menu('home')
  } else if (act === 'resume') resume()
  else if (act === 'night') {
    sunlight(!night.value)
    show()
    dirty = true
  } else if (act === 'sound') {
    g.save.sound = !g.save.sound
    persist()
    unlock(g.save.sound)
    show()
  } else if (act === 'quality') {
    g.save.quality = (g.save.quality + 1) % 3
    persist()
    resize()
    show()
  } else if (act === 'fullscreen') {
    if (document.fullscreenElement) document.exitFullscreen()
    else document.documentElement.requestFullscreen().catch(() => {})
  } else if (act === 'mygarage') {
    visitLot()
    resume()
  } else if (act.startsWith('park-')) {
    returnCar(+act.slice(5))
    resume()
  } else if (act.startsWith('race')) {
    race(+act.slice(4))
    resume()
  } else if (act.startsWith('car')) {
    selectCar(+act.slice(3))
    show()
    dirty = true
  } else if (act.startsWith('paint')) {
    g.save.paint = +act.slice(5)
    carColor.value.set(paints[g.save.paint][1])
    persist()
    show()
    dirty = true
  } else if (act.startsWith('visit')) {
    tour(+act.slice(5))
    resume()
  } else if (act.startsWith('go') && act !== 'garage') {
    cancel()
    spawn(places[+act.slice(2)][1])
    resume()
  } else if (act === 'upgrade') {
    let cost = 2000 * (g.save.level + 1)
    if (g.save.cash >= cost && g.save.level < 3) {
      g.save.cash -= cost
      g.save.level++
      persist()
      effect('gate')
      show()
    }
  } else if (act === 'gallery' || act === 'courier') {
    startJob(act)
    resume()
  } else if (act === 'leave') {
    cancel()
    resume()
  } else menu(act)
}
function pause() {
  if (!ready) return
  if (!g.menu) menu('pause')
  else if (g.menu === 'pause' || g.menu === 'result') resume()
  else if (g.menu !== 'home') action('back')
}
function keydown(e) {
  if (!ready || e.ctrlKey || e.altKey || e.metaKey) return
  let k = e.code
  if (k === 'Escape' || k === 'KeyP') {
    if (!e.repeat) pause()
    return
  }
  if (g.menu) {
    if (k === 'Enter' && !e.repeat && document.activeElement.tagName !== 'BUTTON') {
      if (g.menu === 'home') action('free')
      else if (g.menu === 'pause' || g.menu === 'result') resume()
    }
    return
  }
  if (['Space', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'ArrowDown'].includes(k)) e.preventDefault()
  if (g.dying) return
  keys.add(k)
  if (e.repeat || g.boarding) return
  if (k === 'KeyE' && !g.tour && (g.driving || (!g.talk && closest(g, playerPos())))) {
    toggleCar(true)
    if (g.boarding && !g.boarding.enter) lock()
    return
  }
  if (k === 'KeyF') {
    toggleCar(true)
    if (g.boarding && !g.boarding.enter) lock()
    return
  }
  if (k === 'KeyH' && g.driving) effect('horn')
  if (k === 'KeyR' && g.driving && g.auto.userData.damage) {
    if (Math.abs(g.speed) > 0.5 || g.race) toast('Stop outside a race to repair')
    else {
      repair(g.auto)
      toast('Vehicle repaired')
    }
  }
  if (k === 'KeyX') rescue()
  if ((g.driving && k === 'KeyC') || (!g.driving && k === 'KeyV')) {
    g.cam = g.driving ? (g.cam + 1) % 3 : g.cam === 2 ? 0 : 2
    toast(
      ['Chase camera', g.auto.userData.spec?.bike ? 'Rider camera' : 'Bonnet camera', 'Aerial camera'][g.cam],
      1.35,
    )
  }
  if (k === 'KeyN') sunlight(!night.value)
  if (k === 'KeyM') menu('map')
  if (k === 'KeyG') menu('garage')
  if (k === 'KeyT') menu('events')
  if (k === 'KeyJ') {
    const venue = entrance()
    if (venue) {
      enterPitch(venue)
      if (!g.driving) lock()
    }
  }
  if (!g.driving) {
    if (k === 'KeyZ' && !g.flight) {
      g.prone = !g.prone
      g.crouched = true
      g.standing = 0
    }
    if (k === 'KeyC' && !g.flight) {
      if (g.prone || g.proneTime) g.prone = false
      else {
        g.crouched = !g.crouched
        g.standing = !g.crouched && g.weapon === 3 ? 1.1 : 0
      }
    }
    if (k === 'KeyH') {
      g.injured = !g.injured
      toast(g.injured ? 'Injured run on' : 'Injured run off', 1.3)
    }
    if (k === 'KeyE' && g.tour) returnToCar()
    else if (k === 'KeyE' && g.talk) {
      g.speaker = g.talk
      menu('talk')
    }
    if (k === 'Space') jump(g, down)
    if (k === 'KeyR') reload()
    if (['Digit1', 'Digit2', 'Digit3', 'KeyQ'].includes(k)) {
      g.weapon = k === 'KeyQ' ? 0 : +k.slice(-1)
      g.reload = 0
      g.cam = 0
      g.aim = false
      g.firing = false
      effect('click')
    }
  }
}
function initInput() {
  document.addEventListener('keydown', keydown)
  document.addEventListener('keyup', (e) => keys.delete(e.code))
  document.addEventListener('pointerlockchange', () => {
    locked = !!document.pointerLockElement
    if (!locked) {
      g.aim = false
      g.firing = false
    }
  })
  addEventListener('blur', () => {
    if (!g.menu) menu('pause')
  })
  addEventListener('resize', resize)
  ui.addEventListener('click', (e) => {
    let b = e.target.closest('[data-act]')
    if (b) action(b.dataset.act)
  })
  canvas.addEventListener('contextmenu', (e) => e.preventDefault())
  canvas.addEventListener('mousedown', (e) => {
    if (g.menu) return
    lock()
    if (!g.driving && g.weapon) {
      if (e.button === 0) {
        g.firing = g.weapon !== 3
        shoot()
      }
      if (e.button === 2) g.aim = true
    }
  })
  addEventListener('mouseup', (e) => {
    if (e.button === 0) g.firing = false
    if (e.button === 2) g.aim = false
  })
  addEventListener('mousemove', (e) => {
    if (g.menu || g.boarding || (!locked && !e.buttons)) return
    g.yaw += clamp(e.movementX, -180, 180) * (g.aim ? 0.0016 : 0.0032)
    if (!g.driving) g.pitch = clamp(g.pitch - e.movementY * (g.aim ? 0.0015 : 0.0027), -0.74, 0.61)
    g.look = 1.15
  })
}
function update(now) {
  const dt = min(0.09, (now - last) * 0.001 || 0.016)
  last = now
  // A mouse press can finish an event between animation frames.
  if (g.menu === 'result' && ui.querySelector('#hud')) menu('result')
  if (!g.menu) {
    let steps = Math.ceil(dt * 90)
    for (let i = 0; i < steps && !g.menu; i++) frame(dt / steps)
    if (g.menu) menu(g.menu)
    hud()
    audio(g)
  }
  if (!g.menu || dirty) {
    let p = playerPos()
    if (dirty || g.time > refresh) {
      cull(p, g.save.quality)
      refresh = g.time + 0.16
    }
    view(dirty ? 0 : dt)
    lightFrame(p, g.time)
    if (g.save.quality === 1 && (dirty || renderer.info.render.frame % 2 === 0))
      renderer.shadowMap.needsUpdate = true
    renderer.render(scene, camera)
    dirty = false
  }
  requestAnimationFrame(update)
}
async function main() {
  ui.innerHTML =
    '<div id="loading"><div class="tag">MUMBAI &nbsp; / &nbsp; INDIA</div><h2>MARINE <span>DRIVE</span></h2><i></i><p>Loading the waterfront</p></div>'
  renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    alpha: false,
  })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  resize()
  if (['#training', '#training-verify'].includes(location.hash)) return practice(renderer, canvas, ui)
  await load()
  g.pets = await pets(new GLTFLoader())
  coast()
  city()
  props()
  await scenery(new GLTFLoader())
  await buildLot(g)
  flush()
  setup()
  view(0)
  cull(playerPos(), g.save.quality)
  lightFrame(playerPos(), 0)
  renderer.render(scene, camera)
  await document.fonts.ready
  initInput()
  ready = true
  show()
  if (location.hash === '#verify')
    window.verify = {
      camera,
      scene,
      g,
      action,
      frame,
      view,
      renderer,
      setup,
      playerPos,
      spawn,
      route,
      race,
      menu,
    }
  requestAnimationFrame(update)
}
main().catch((err) => {
  console.error(err)
  ui.innerHTML =
    '<section><h2>Could not start</h2><p>Use Chrome or Edge with hardware acceleration enabled. Restart the browser after changing graphics settings.</p><p id="error"></p></section>'
  document.getElementById('error').textContent = err.message
})
