import { T, V, dir, paint, clamp, textMap } from './base'
import { loadLeonard, leonard, stepWalker, resetWalker, jump } from './leonard'

export async function practice(renderer, canvas, ui) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(49, 1, 0.05, 120)
  const g = { yaw: 0, pitch: -0.16, jump: 0, fall: 0, hero: leonard(await loadLeonard(), scene) }
  const root = g.hero.root,
    pressed = new Set(),
    down = (...keys) => keys.some((k) => pressed.has(k))
  scene.background = new T.Color(0xb2c7d9)
  scene.fog = new T.Fog(0xb2c7d9, 13, 44)
  const sky = new T.HemisphereLight(0xf1f8ff, 0xe7c8a5, 1.88)
  const sun = new T.DirectionalLight(0xffebcb, 2.15)
  sun.position.set(-5, 9, 4)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.1, far: 26 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = 0.018
  scene.add(sky, sun, sun.target)
  const concrete = paint(
    512,
    512,
    (c, w, h) => {
      c.fillStyle = '#e1e4e5'
      c.fillRect(0, 0, w, h)
      const pixels = c.getImageData(0, 0, w, h)
      for (let i = 0; i < pixels.data.length; i += 4) {
        const value = Math.random() * 10 - 5
        for (let j = 0; j < 3; j++) pixels.data[i + j] += value
      }
      c.putImageData(pixels, 0, 0)
      c.strokeStyle = '#00000026'
      c.strokeRect(0.5, 0.5, w - 1, h - 1)
    },
    true,
  )
  concrete.repeat.set(32, 32)
  const floor = new T.Mesh(
    new T.PlaneGeometry(96, 96),
    new T.MeshStandardMaterial({ map: concrete, color: 0xadb5bc, roughness: 0.94 }),
  )
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  scene.add(floor)
  const top = 0.8,
    half = 2.9,
    front = -0.2,
    rear = -4
  const slab = (y, h, tint, w = half * 2, d = front - rear) => {
    const o = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshStandardMaterial({ color: tint }))
    o.position.set(0, y, (rear + front) * 0.5)
    o.castShadow = true
    o.receiveShadow = true
    scene.add(o)
  }
  slab(0.36, 0.72, 0x304155)
  slab(0.71, 0.065, 0xffbb1f, 5.82, 3.82)
  slab(0.77, 0.06, 0x657580, 5.85, 3.85)
  const mark = new T.Mesh(
    new T.PlaneGeometry(1.6, 0.24),
    new T.MeshBasicMaterial({ map: textMap('01    /    0.80 M', '#1a2737', '#ffcf36', 512, 78) }),
  )
  mark.position.set(1.83, 0.38, front + 0.004)
  scene.add(mark)
  let cameraY = 0.99
  function reset(onDeck = false) {
    root.position.set(0, onDeck ? top : 0, onDeck ? -2 : 3)
    cameraY = root.position.y + 0.99
    root.rotation.y = 0
    g.yaw = 0
    g.pitch = -0.16
    g.jump = g.fall = 0
    pressed.clear()
    resetWalker(g)
  }
  reset()
  ui.innerHTML =
    '<div id="practice"><div id="status"><small>MARINE DRIVE &nbsp; / &nbsp; LEONARD</small><strong></strong></div><button id="exit">Main menu &nbsp; ↗</button><div id="hints"><kbd>WASD</kbd> Move &nbsp; <kbd>Shift</kbd> Run &nbsp; <kbd>Space</kbd> Jump <kbd>C</kbd> Crouch <kbd>H</kbd> Injury <kbd>B</kbd> Platform <kbd>R</kbd> Reset</div></div>'
  const label = ui.querySelector('strong')
  ui.querySelector('#exit').onclick = () => {
    location.hash = ''
    location.reload()
  }
  canvas.focus()
  let paused = false,
    zoom = 4.15
  function resize() {
    renderer.shadowMap.enabled = true
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.15, Math.sqrt(1536000 / (innerWidth * innerHeight))))
    renderer.setSize(innerWidth, innerHeight, false)
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
  }
  resize()
  addEventListener('resize', resize)
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault()
    if (e.repeat) return
    if (e.code === 'KeyR' || e.code === 'KeyB') reset(e.code === 'KeyB')
    if (!paused && e.code === 'KeyH') g.injured = !g.injured
    if (!paused && e.code === 'KeyC' && !g.flight) g.crouched = !g.crouched
    if (!paused && e.code === 'Space') jump(g, down)
    if (e.code === 'KeyP') {
      paused = !paused
      pressed.clear()
    }
    if (!paused) pressed.add(e.code)
  })
  addEventListener('keyup', (e) => pressed.delete(e.code))
  addEventListener('blur', () => pressed.clear())
  canvas.addEventListener('click', () => canvas.requestPointerLock()?.catch(() => {}))
  canvas.addEventListener('wheel', (e) => (zoom = clamp(zoom + e.deltaY * 0.002, 2.35, 6)))
  addEventListener('mousemove', (e) => {
    if (paused || (!e.buttons && document.pointerLockElement !== canvas)) return
    g.yaw += clamp(e.movementX, -150, 150) * 0.0035
    g.pitch = clamp(g.pitch - e.movementY * 0.003, -0.92, 0.15)
  })
  function resolve(p, oldX, oldZ) {
    p.x = clamp(p.x, -23, 23)
    p.z = clamp(p.z, -23, 23)
    const edge = 0.17
    if (p.y < top - 0.001) {
      if (Math.abs(p.x) < half + edge && p.z > rear - edge && p.z < front + edge) {
        if (oldZ >= front + edge) p.z = front + edge
        else if (oldZ <= rear - edge) p.z = rear - edge
        else if (Math.abs(oldX) >= half + edge) p.x = Math.sign(oldX) * (half + edge)
        else if (Math.abs(p.x) > half) p.x = Math.sign(p.x) * (half + edge)
        else p.z = p.z > (front + rear) / 2 ? front + edge : rear - edge
      }
      return 0
    }
    return Math.abs(p.x) <= half && p.z >= rear && p.z <= front ? top : 0
  }
  function tick(dt) {
    stepWalker(g, dt, down, resolve)
    const lift = g.flight?.spec.drop ? 0 : g.jump * 0.6
    cameraY += (root.position.y + 0.99 - lift - (g.crouched ? 0.25 : 0) - cameraY) * (1 - Math.exp(-dt * 10))
  }
  function draw() {
    const p = root.position
    const look = p.clone().setY(cameraY)
    camera.position.copy(look).addScaledVector(dir(g.yaw), -zoom * Math.cos(g.pitch))
    camera.position.y = Math.max(0.96, look.y - zoom * Math.sin(g.pitch))
    camera.lookAt(look)
    sun.position.set(p.x - 5, 9, p.z + 4)
    sun.target.position.set(p.x, 0, p.z)
    let text = paused
      ? 'Paused · P to resume'
      : g.hero.name + (g.injured && g.hero.name !== 'Injured Run' ? ' · Injured' : '')
    if (label.textContent !== text) label.textContent = text
    renderer.render(scene, camera)
  }
  let prev = 0
  if (location.hash === '#training-verify')
    window.verify = { g, pressed, tick, draw, reset, renderer, camera }
  renderer.setAnimationLoop((now) => {
    let elapsed = prev ? Math.min(0.08, (now - prev) * 0.001) : 0
    prev = now
    if (!paused)
      while (elapsed > 0) {
        const dt = Math.min(1 / 90, elapsed)
        tick(dt)
        elapsed -= dt
      }
    draw()
  })
}
