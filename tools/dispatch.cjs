const { buildSync } = require('esbuild')
const assert = require('node:assert/strict')
global.document = {
  createElement: () => ({
    getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }),
  }),
}
const lib = { exports: {} }
new Function(
  'module',
  'require',
  buildSync({
    stdin: {
      contents: "export * from './src/dispatch';export * from './src/base'",
      resolveDir: process.cwd(),
    },
    bundle: true,
    platform: 'node',
    external: ['three'],
    write: false,
    format: 'cjs',
  }).outputFiles[0].text,
)(lib, require)
const { T, route, camera, report, pursuit } = lib.exports
const g = {
  time: 0,
  heat: 0,
  traffic: [],
  near: [],
  road: { s: 1500, d: -8 },
  patrol: Array.from({ length: 3 }, () => ({
    position: new T.Vector3(),
    rotation: {},
    visible: false,
    userData: { flash: [] },
  })),
}
const p = route(1500, -8)
camera.position.copy(route(1500, -8, 2))
camera.lookAt(route(1530, -8, 2))
camera.updateMatrixWorld()
const f = new T.Frustum().setFromProjectionMatrix(
  new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
)
const tick = (seconds) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) {
    g.time += 1 / 60
    pursuit(
      g,
      1 / 60,
      p,
      () => {},
      () => {},
    )
  }
}
for (const [i, delay] of [30, 20, 15, 10, 6].entries()) {
  g.heat = 0
  for (const o of g.patrol) o.visible = false
  report(g, i * 12 + 1)
  tick(delay - 1 / 60)
  assert.equal(g.dispatch.units.length, 0)
  tick(1 / 60)
  assert.equal(g.dispatch.units.length, 1)
  const car = g.patrol[0],
    initial = p.distanceTo(car.position)
  assert(initial > 135 && !f.containsPoint(car.position))
  tick(1)
  assert(p.distanceTo(car.position) < initial - 25)
  console.log(i + 1, 'stars', delay + 's', Math.round(initial) + 'm out of sight')
}
tick(4.95)
assert.equal(g.dispatch.units.length, 1)
tick(0.1)
assert.equal(g.dispatch.units.length, 2)
p.copy(route(1700, -8))
g.road.s = 1700
tick(12.1)
assert.equal(g.dispatch.last.s, 1500)
assert.equal(Math.ceil(g.heat / 12), 4)
tick(49)
assert.equal(g.heat, 0)
assert(!g.patrol.some((o) => o.visible))
console.log('Delayed backup, last sighting and escape passed')
p.copy(route(1500, -8))
g.road.s = 1500
report(g, 1)
tick(62)
assert.equal(g.dispatch.units.length, 1)
report(g, 12)
tick(19.95)
assert.equal(g.dispatch.units.length, 1)
tick(0.1)
assert.equal(g.dispatch.units.length, 2)
console.log('Escalation after an extended one-star pursuit passed')
