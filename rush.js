const $ = (id) => document.getElementById(id)
const areas = ['Nariman Point', 'Brabourne', 'Churchgate', 'Wankhede', 'Marine Lines', 'Chowpatty']
let state = 'menu',
  s = {},
  sound = true,
  audio,
  high = 0,
  clock = 0,
  last = 0,
  braking = false
try {
  high = Number(localStorage.getItem('midnight-score')) || 0
} catch {}
function record() {
  $('best').textContent = high ? 'PERSONAL BEST   /   ' + high.toLocaleString('en-IN') : ''
}
record()
function unlock() {
  if (!sound || !window.AudioContext) return
  audio ??= new AudioContext()
  if (audio.state === 'suspended') audio.resume()
}
function cue(hz, end, sec = 0.19, vol = 0.065, type = 'sine') {
  if (!sound || !audio) return
  const osc = audio.createOscillator(),
    g = audio.createGain(),
    t = audio.currentTime
  osc.type = type
  osc.frequency.setValueAtTime(hz, t)
  osc.frequency.exponentialRampToValueAtTime(end, t + sec)
  g.gain.setValueAtTime(vol, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + sec)
  osc.connect(g).connect(audio.destination)
  osc.start()
  osc.stop(t + sec)
}
function say(text, seconds = 1.1) {
  $('notice').textContent = text
  s.note = seconds
}
function nextSector() {
  // One continuous safe route, with at least 38 metres between decisions.
  let lane = Math.floor(Math.random() * 3) - 1
  const origin = s.next
  const add = (offset, l, id) => s.objects.push({ lane: l, id, z: origin + offset })
  for (let i = 0; i < 4; i++) {
    let offset = 70 + i * 80
    add(offset, lane, 'gem')
    let other = [-1, 0, 1].filter((n) => n !== lane)
    if (i || origin > 0)
      add(
        offset,
        other[Math.floor(Math.random() * 2)],
        Math.random() < 0.65 ? 1 : 2 + Math.floor(Math.random() * 2),
      )
    if (i < 3) {
      const next = lane === 0 ? (Math.random() > 0.5 ? -1 : 1) : 0
      if (i === 1 && origin >= 3 * 410)
        add(
          offset + 38,
          other.find((value) => value !== next),
          1,
        )
      lane = next
    }
  }
  add(394, lane, 'gate')
  s.next += 410
}
function start() {
  unlock()
  cue(160, 710, 0.35)
  s = {
    z: 0,
    speed: 32,
    time: 90,
    target: 0,
    lane: 0,
    lit: 0,
    charge: 0,
    combo: 0,
    score: 0,
    objects: [],
    sparks: [],
    next: 0,
    boost: 0,
    flash: 0,
  }
  nextSector()
  nextSector()
  state = 'play'
  braking = false
  document.body.classList.add('racing')
  $('menu').hidden = true
  $('hud').hidden = false
  $('pause').hidden = false
  say('COLLECT  ◆  ◆', 1.55)
  hud()
}
function finish(quit = false) {
  state = 'end'
  braking = false
  let win = s.lit === 6
  if (win) s.score += Math.ceil(s.time) * 100
  cue(win ? 400 : 185, win ? 1550 : 52, 0.6)
  high = Math.max(s.score, high)
  try {
    localStorage.setItem('midnight-score', high)
  } catch {}
  document.body.classList.remove('racing')
  $('menu').hidden = false
  $('hud').hidden = true
  $('pause').hidden = true
  $('title').innerHTML = win
    ? 'CITY<br><em>LIT UP</em>'
    : quit
      ? 'RUN<br><em>OVER</em>'
      : 'TIME<br><em>UP</em>'
  $('summary').innerHTML =
    s.lit +
    ' / 6 districts lit &nbsp; · &nbsp; ' +
    s.score.toLocaleString('en-IN') +
    ' points<br>' +
    (win ? Math.ceil(s.time) + ' seconds left. Mumbai shines!' : 'Try another run to light the coast.')
  $('start').innerHTML = 'PLAY AGAIN <span>❯❯</span>'
  record()
}
function hud() {
  $('district').textContent = s.lit + 1 + ' / 6   ' + areas[s.lit].toUpperCase()
  if ($('steps').dataset.n !== String(s.lit)) {
    $('steps').innerHTML = areas.map((a, i) => '<i class="' + (i < s.lit ? 'on' : '') + '"></i>').join('')
    $('steps').dataset.n = s.lit
  }
  $('time').textContent = Math.ceil(s.time) + 's'
  $('time').style.color = s.time < 15 ? pink : '#fff6dd'
  $('score').textContent = s.score.toLocaleString('en-IN')
  $('speed').textContent = Math.round(s.speed * 3.6) + ' KM/H'
  let gate = s.objects.find((o) => o.id === 'gate' && !o.done)
  $('bank').textContent =
    '◆'.repeat(s.charge) +
    '◇'.repeat(2 - s.charge) +
    '   ' +
    (s.charge === 2
      ? 'GATE ' + ['LEFT', 'CENTRE', 'RIGHT'][gate.lane + 1] + ' · ' + Math.ceil(gate.z - s.z) + ' M'
      : 'CHARGE ' + s.charge + '/2')
}
function particles(color) {
  let p = point(0, s.lane)
  for (let i = 0; i < 20; i++)
    s.sparks.push({
      x: p.x,
      y: p.y - unit * 0.18,
      vx: Math.random() * 600 - 300,
      vy: -Math.random() * 490,
      life: 0.48,
      color,
    })
}
function pass(o) {
  o.done = true
  let d = Math.abs(s.lane - o.lane)
  if (o.id === 'gem') {
    if (d > 0.48) return
    s.charge = Math.min(2, s.charge + 1)
    s.score += 100
    particles(ice)
    cue(640, 1480)
    if (s.charge === 2) say('CHARGED  •  FIND THE ARCH', 0.93)
  } else if (o.id === 'gate') {
    if (d < 0.49 && s.charge === 2) {
      s.lit++
      s.combo++
      s.charge = 0
      s.score += 1000 + 250 * (s.combo - 1)
      particles(gold)
      cue(310, 1290, 0.49)
      say(areas[s.lit - 1].toUpperCase() + ' LIT  •  ' + s.combo + '× STREAK', 1.55)
    } else {
      say(s.charge < 2 ? 'NEED TWO CHARGES' : 'MISSED  •  CHARGE SAVED')
      s.combo = 0
      cue(235, 90)
    }
    nextSector()
  } else if (d < 0.61) {
    s.speed = 12
    s.boost = 0
    s.combo = 0
    s.charge = Math.max(0, s.charge - 1)
    s.flash = 0.32
    particles(pink)
    say('BUMP  •  RECHARGE')
    cue(96, 28, 0.27, 0.11, 'triangle')
  } else if (d < 1.04) {
    s.boost = 1.7
    s.score += 150
    cue(94, 290, 0.33, 0.045, 'triangle')
    say('CLOSE PASS  +150', 0.75)
  }
}
function update(dt) {
  s.time -= dt
  if (s.time <= 0) {
    s.time = 0
    finish()
    return
  }
  s.note -= dt
  if (s.note <= 0) $('notice').textContent = ''
  s.flash = Math.max(0, s.flash - dt * 1.4)
  s.boost -= dt
  const goal = braking ? 18 : s.boost > 0 ? 53 : 36 + s.lit * 1.3
  s.speed += Math.min(1, dt * (braking ? 5 : 1.5)) * (goal - s.speed)
  s.z += s.speed * dt
  s.lane += Math.sign(s.target - s.lane) * Math.min(dt * 4.8, Math.abs(s.target - s.lane))
  for (let o of s.objects) if (!o.done && o.z <= s.z) pass(o)
  if (s.lit === 6) {
    finish()
    return
  }
  while (s.objects[0]?.done) s.objects.shift()
  for (let p of s.sparks) {
    p.x += dt * p.vx
    p.y += dt * p.vy
    p.vy += 650 * dt
    p.life -= dt
  }
  s.sparks = s.sparks.filter((p) => p.life > 0)
  hud()
}
function steer(dir) {
  if (state === 'play') s.target = Math.max(-1, Math.min(1, s.target + dir))
}
function panel(help) {
  if ($('panel').open) return
  if (state === 'play') state = 'pause'
  braking = false
  $('heading').textContent = help ? 'HOW TO PLAY' : 'PAUSED'
  $('rules').hidden = !help
  $('close').textContent = state === 'pause' ? 'RESUME' : 'BACK'
  $('quit').hidden = state !== 'pause'
  $('panel').showModal()
}
function resume() {
  $('panel').close()
  if (state === 'pause') state = 'play'
  last = performance.now()
}
$('panel').oncancel = (e) => {
  e.preventDefault()
  resume()
}
$('start').onclick = start
$('pause').onclick = () => panel(false)
$('help').onclick = $('guide').onclick = () => panel(true)
$('close').onclick = resume
$('quit').onclick = () => {
  resume()
  finish(true)
}
$('audio').onclick = () => {
  sound = !sound
  $('audio').classList.toggle('muted', !sound)
  unlock()
  cue(440, 660)
}
for (let id of ['left', 'right', 'brake'])
  $(id).onpointerdown = (e) => {
    e.preventDefault()
    $(id).setPointerCapture(e.pointerId)
    if (id === 'brake') braking = true
    else steer(id === 'left' ? -1 : 1)
  }
$('brake').onlostpointercapture = () => (braking = false)
addEventListener('keydown', (e) => {
  if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return
  let k = e.code
  if ($('panel').open) {
    if (k === 'KeyP') resume()
    return
  }
  if (k === 'Enter' && state !== 'play' && e.target === document.body) {
    start()
    return
  }
  if (state !== 'play') return
  if (['Escape', 'KeyP'].includes(k)) panel(false)
  else if (['KeyA', 'ArrowLeft'].includes(k)) steer(-1)
  else if (['KeyD', 'ArrowRight'].includes(k)) steer(1)
  else if (['ArrowDown', 'KeyS'].includes(k)) braking = true
})
addEventListener('keyup', (e) => {
  if (['ArrowDown', 'KeyS'].includes(e.code)) braking = false
})
addEventListener('blur', () => {
  if (state === 'play') panel(false)
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden && state === 'play') panel(false)
})
function frame(now) {
  let dt = Math.max(0, Math.min(0.25, (now - last) / 1000))
  last = now
  if (state !== 'pause') clock += dt
  while (dt > 0 && state === 'play') {
    let slice = Math.min(dt, 1 / 60)
    update(slice)
    dt -= slice
  }
  drawWorld(s, clock, state === 'menu' || state === 'end')
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
