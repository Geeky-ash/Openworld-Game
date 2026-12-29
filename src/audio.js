// Real-time vehicle and environmental effects. No recordings or music.
let ctx, master, motor, wind, bus, air, buffer, siren, alert
export function unlock(enabled) {
  if (!ctx) {
    ctx = new AudioContext()
    master = ctx.createGain()
    master.connect(ctx.destination)
    const node = (type, dest, level = 0) => {
      let a = ctx.createOscillator()
      a.type = type
      let b = ctx.createGain()
      b.gain.value = level
      a.connect(b)
      b.connect(dest)
      a.start()
      return a
    }
    bus = ctx.createGain()
    bus.gain.value = 0
    bus.connect(master)
    let filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 460
    filter.connect(bus)
    motor = [
      node('sawtooth', filter, 0.41),
      node('triangle', filter, 0.65),
      node('sawtooth', filter, 0.18),
      node('sine', filter, 0.22),
    ]
    buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
    let ch = buffer.getChannelData(0)
    for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1
    wind = ctx.createBufferSource()
    wind.buffer = buffer
    wind.loop = true
    let f = ctx.createBiquadFilter()
    f.type = 'lowpass'
    f.frequency.value = 710
    air = ctx.createGain()
    air.gain.value = 0
    wind.connect(f)
    f.connect(air)
    air.connect(master)
    wind.start()
    alert = ctx.createGain()
    alert.gain.value = 0
    alert.connect(master)
    siren = node('sine', alert, 0.13)
  }
  ctx.resume().catch(() => {})
  master.gain.setTargetAtTime(enabled ? 0.55 : 0, ctx.currentTime, 0.02)
}
export function effect(kind) {
  if (!ctx) return
  let t = ctx.currentTime
  function sound(type, hz, last, len, vol) {
    let a = type === 'noise' ? ctx.createBufferSource() : ctx.createOscillator(),
      amp = ctx.createGain()
    if (type === 'noise') {
      a.buffer = buffer
      let f = ctx.createBiquadFilter()
      f.type = 'lowpass'
      f.frequency.value = hz
      a.connect(f)
      f.connect(amp)
    } else {
      a.type = type
      a.frequency.setValueAtTime(hz, t)
      a.frequency.exponentialRampToValueAtTime(last, t + len)
      a.connect(amp)
    }
    amp.gain.setValueAtTime(vol, t)
    amp.gain.exponentialRampToValueAtTime(0.001, t + len)
    amp.connect(master)
    a.start(t)
    a.stop(t + len)
  }
  if (kind === 'horn') {
    for (let f of [360, 448]) sound('sawtooth', f, f, 0.64, 0.132)
  }
  if (kind === 'shot') {
    sound('noise', 5500, 0, 0.37, 0.96)
    sound('triangle', 183, 31, 0.21, 0.9)
  }
  if (kind === 'hit') {
    sound('noise', 1200, 0, 0.44, 0.83)
    sound('sine', 110, 19, 0.34, 0.8)
  }
  if (kind === 'door') {
    sound('noise', 650, 0, 0.09, 0.27)
    sound('sine', 106, 42, 0.16, 0.52)
  }
  if (kind === 'gate') sound('sine', 650, 1200, 0.26, 0.22)
  if (kind === 'tick') sound('sine', 418, 418, 0.2, 0.23)
  if (kind === 'step') sound('noise', 640, 0, 0.19, 0.21)
  if (kind === 'click') sound('triangle', 280, 86, 0.14, 0.24)
}
export function audio(game) {
  if (!ctx) return
  let { menu, driving, speed, heat, accel, slide, boosting } = game,
    t = ctx.currentTime,
    s = Math.abs(speed)
  let rpm = 31 + (s % 12) * 5.25 + Math.min(Math.floor(s / 12), 4) * 6 + accel * 19 + (boosting ? 11 : 0)
  const bike = game.auto?.userData.spec?.bike
  const ratios = bike ? [1, 1.51, 2.53, 0.5] : [1, 1.98, 3.01, 0.51]
  if (bike) rpm = 35 + (s % 11) * 6.7 + accel * 23
  motor.forEach((o, i) => o.frequency.setTargetAtTime(rpm * ratios[i], t, 0.08))
  bus.gain.setTargetAtTime(
    menu || !driving || game.boarding ? 0 : 0.067 + accel * 0.124 + s * 0.0015,
    t,
    0.085,
  )
  air.gain.setTargetAtTime(
    menu ? 0 : 0.04 + 0.015 * Math.sin(t * 1.4) + s * 0.003 + (slide ? 0.3 : 0),
    t,
    0.08,
  )
  alert.gain.setTargetAtTime(menu || !heat ? 0 : 0.4, t, 0.15)
  siren.frequency.setTargetAtTime(640 + 220 * Math.sin(t * 6), t, 0.02)
}
