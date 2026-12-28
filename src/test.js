import { T, V, camera, scene, route, dir, right, flush, cull, PI } from './base'
import { load, person, car } from './models'
import { coast, sunlight, lightFrame } from './coast'
import { city } from './city'
import { props } from './props'
async function main() {
  const renderer = new T.WebGLRenderer({
    canvas: document.querySelector('#view'),
    antialias: true,
    powerPreference: 'high-performance',
  })
  renderer.setSize(innerWidth, innerHeight)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  await load()
  coast()
  city()
  props()
  flush()
  let auto = car(0, true),
    a = person(0),
    b = person(1)
  let traffic = [car(2), car(1), car(3)]
  window.snap = (s, d, x, y, z, look = 0, hy = 1, state = 0, off = 0, night = false) => {
    let p = route(s, d, 0.015)
    auto.position.copy(p)
    auto.rotation.y = -p.h
    a.root.position.copy(route(s, d - 2, 0.018))
    a.root.rotation.y = -p.h
    a.root.visible = !!state
    a.animate(0.01, state === 3 ? 1 : 0, state === 2 ? 1 : 0)
    b.root.position.copy(route(s + 1, -16, 0.16))
    b.root.rotation.y = -p.h + PI
    traffic.forEach((o, i) => {
      let v = route(s + 20 + i * 25, i === 0 ? -6 : 6, 0.01)
      o.position.copy(v)
      o.rotation.y = -v.h + (i === 0 ? 0 : PI)
    })
    camera.position.copy(p).addScaledVector(right(p.h), x).addScaledVector(dir(p.h), z).setY(y)
    camera.lookAt(p.clone().addScaledVector(right(p.h), off).addScaledVector(dir(p.h), look).setY(hy))
    sunlight(night)
    cull(p)
    lightFrame(p, 0)
    for (let i = 0; i < 2; i++) renderer.render(scene, camera)
    console.log(JSON.stringify(renderer.info.render))
  }
  window.ready = true
}
main()
