const { chromium } = require('playwright'),
  { pathToFileURL } = require('url'),
  assert = require('node:assert/strict')
;(async () => {
  const b = await chromium.launch({ channel: 'chrome' })
  try {
    const p = await b.newPage({ viewport: { width: 1152, height: 648 } })
    const errors = []
    p.on('pageerror', (e) => {
      console.error(e.message.slice(0, 180))
      errors.push(e.message.slice(0, 180))
    })
    p.on('console', (m) => {
      if (['error', 'warning'].includes(m.type())) {
        if (errors.length < 4) console.log(m.text().slice(0, 130))
        if (m.type() === 'error') errors.push(m.text().slice(0, 100))
      }
    })
    await p.goto(pathToFileURL('Marine Drive.html').href + '#training-verify')
    await p.waitForFunction(() => window.verify, null, { timeout: 25000 })
    const state = () =>
      p.evaluate(() => {
        const { g } = verify,
          r = g.hero.root
        return {
          x: r.position.x,
          y: r.position.y,
          z: r.position.z,
          rot: r.rotation.y,
          clip: g.hero.name,
          hipXZ: [g.hero.hips.position.x, g.hero.hips.position.z],
          weight: g.hero.actions[g.hero.name].getEffectiveWeight(),
        }
      })
    const snap = async (name) => {
      await p.screenshot({ path: 'checks/leo-' + name + '.jpg', quality: 91 })
    }
    async function check(clip) {
      await p.waitForFunction(
        (n) => verify.g.hero.name === n && verify.g.hero.actions[n].getEffectiveWeight() > 0.98,
        clip,
        { timeout: 4500 },
      )
      const s = await state()
      assert.deepEqual(s.hipXZ, [0, 0])
      console.log(s.clip, s.x.toFixed(2), s.z.toFixed(2), s.rot.toFixed(2))
      return s
    }
    const key = p.keyboard
    await check('Breathing Idle')
    await p.waitForTimeout(370)
    await snap('idle')
    assert.equal((await state()).z, 3)
    await key.down('w')
    assert.ok((await check('Walking')).z < 3)
    await snap('walk')
    await key.down('Shift')
    assert.ok((await check('Running')).z < 2.4)
    await snap('run')
    await key.up('Shift')
    await key.up('w')
    await check('Breathing Idle')
    await key.down('s')
    const back = await check('Walking')
    assert.ok(Math.cos(back.rot) < -0.9)
    await key.up('s')
    await p.waitForTimeout(300)
    await snap('front')
    await key.press('r')
    await key.down('Shift')
    await key.down('s')
    const reverse = await check('Running Backward')
    assert.ok(reverse.z > 3 && Math.cos(reverse.rot) > 0.95)
    await snap('reverse')
    await key.up('s')
    await key.down('w')
    await check('Running')
    await key.down('d')
    await key.up('w')
    await check('Running Right Turn')
    await snap('turn')
    await check('Running')
    await key.press('h')
    await check('Injured Run')
    await snap('injured')
    await key.press('h')
    await check('Running')
    await key.up('d')
    await key.up('Shift')
    await key.press('r')
    await key.press('c')
    await check('Crouching Idle')
    await snap('crouch')
    await key.down('a')
    const low = await check('Crouched Walking')
    assert.ok(low.x < 0)
    await snap('low')
    await key.down('Shift')
    await check('Crouched Run')
    await key.up('a')
    await key.up('Shift')
    await check('Crouching Idle')
    await key.press('c')
    await check('Breathing Idle')
    await key.press('r')
    async function leap(big) {
      await key.press('r')
      if (big) {
        await key.down('Shift')
        await key.down('a')
        await check('Running')
      }
      await key.press('Space')
      await check(big ? 'Big Jump' : 'Jumping')
      await p.waitForFunction((h) => verify.g.jump > h, big ? 1.14 : 0.76, { timeout: 3000 })
      await snap(big ? 'big' : 'jump')
      await key.up('a')
      await key.up('Shift')
      await check('Breathing Idle')
      assert.equal((await state()).y, 0)
    }
    await leap(false)
    await leap(true)
    await key.press('r')
    await key.down('w')
    await p.waitForFunction(() => verify.g.hero.root.position.z < 0.03, null, { timeout: 3500 })
    await p.waitForTimeout(120)
    assert.ok((await state()).z >= -0.04)
    await key.press('Space')
    await check('Jumping')
    await p.waitForFunction(() => verify.g.flight?.landed !== undefined)
    await key.up('w')
    await check('Breathing Idle')
    assert.equal((await state()).y, 0.8)
    await snap('deck')
    await key.down('w')
    await check('Jumping Down')
    await snap('drop')
    await key.up('w')
    await check('Breathing Idle')
    assert.equal((await state()).y, 0)
    await key.press('b')
    assert.equal((await state()).y, 0.8)
    await key.press('r')
    const verifyClips = await p.evaluate(() =>
      Object.entries(verify.g.hero.actions).map(([name, a]) => [
        name,
        a
          .getClip()
          .tracks.filter((t) => t.name.endsWith('.position'))
          .every((t) => t.values.every((v, i) => i % 3 === 1 || v === 0)),
      ]),
    )
    assert.equal(verifyClips.length, 19)
    assert.ok(verifyClips.every(([, valid]) => valid))
    assert.deepEqual(errors, [])
    console.log('PASSED')
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e.message.slice(0, 350), e.stack?.split('\n').at(-1))
  process.exitCode = 1
})
