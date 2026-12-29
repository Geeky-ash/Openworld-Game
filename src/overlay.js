import {
  T,
  V,
  camera,
  map,
  route,
  project,
  end,
  right,
  dir,
  PI,
  sin,
  cos,
  hypot,
  abs,
  min,
  max,
  round,
  floor,
  clamp,
  dist,
} from './base'
import { capacity, events, places, paints, cars, g, playerPos, entrance } from './play'
import { lot, collection, closest } from './motors'
import { venues, radial } from './stadium'
import { night, shore } from './coast'
const ui = document.querySelector('#ui')
export const icon = (id, size = 21) =>
  '<svg aria-hidden="true" width="' +
  size +
  '" height="' +
  size +
  '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">' +
  {
    pin: '<path d="M12 22S4 14.5 4 9a8 8 0 1 1 16 0c0 5.5-8 13-8 13Z"/><circle cx="12" cy="9" r="2.4"/>',
    race: '<path d="M5 21V4M5 5c6-5 8 3 16-1v11c-8 4-10-4-16 1"/><path fill="currentColor" stroke="none" d="M5 5l5-1v5L5 10zm5 4 5 1v5l-5-1zm5-4h5v5h-5z"/>',
    play: '<path fill="currentColor" stroke="none" d="M5 2l16 10L5 22z"/>',
    next: '<path d="m9 5 7 7-7 7"/>',
    back: '<path d="M21 12H3m8-8-8 8 8 8"/>',
    controls:
      '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 9h.1M10 9h.1M14 9h.1M18 9h.1M6 12h.1M10 12h.1M14 12h.1M18 12h.1M8 16h8"/>',
    volume: '<path d="M3 9v6h4l6 5V4L7 9H3zm13-1q4 4 0 8m3-11q6 7 0 14"/>',
    mute: '<path d="M3 9v6h4l6 5V4L7 9H3zm13 1 5 5m0-5-5 5"/>',
    full: '<path d="M3 9V3h6M15 3h6v6m0 6v6h-6m-6 0H3v-6"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>',
    moon: '<path d="M21 14A9 9 0 0 1 10 3c-3 9 3 13 11 11Z"/>',
    map: '<path d="M2 6l6-3 8 3 6-3v15l-6 3-8-3-6 3zm6-3v15m8 3V6"/>',
    garage: '<path d="M2 21V8l10-6 10 6v13M6 20V10h12v10M6 14h12M6 18h12"/>',
    pause: '<path d="M8 5v14M16 5v14" stroke-width="4"/>',
    check: '<path d="m4 13 5 5L20 6"/>',
    person: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-10 16-10 16 0"/>',
  }[id] +
  '</svg>'
const money = (n) => '₹' + Math.round(n).toLocaleString('en-IN')
const btn = (action, label, glyph = 'next', primary = false) =>
  '<button class="bar ' +
  (primary ? 'primary' : '') +
  '" data-act="' +
  action +
  '">' +
  icon(glyph) +
  '<span>' +
  label +
  '</span>' +
  icon('next', 15) +
  '</button>'
const small = (action, label, ico) =>
  '<button class="small" title="' +
  label +
  '" aria-label="' +
  label +
  '" data-act="' +
  action +
  '">' +
  icon(ico) +
  '</button>'
const keys = (list) =>
  list.map(([a, b]) => '<div class="row"><span>' + a + '</span><b>' + b + '</b></div>').join('')
const label = (name, tag = 'Mumbai  /  Marine Drive') =>
  '<div class="tag">' + tag + '</div><h2>' + name + '</h2>'
const key = (a) => '<kbd>' + a + '</kbd>'
const back = () => '<button class="back" data-act="back">' + icon('back', 18) + ' Back</button>'
const area = () =>
  g.tour
    ? places[g.tour.index][0]
    : places.reduce((a, b) => (abs(b[1] - g.road.s) < abs(a[1] - g.road.s) ? b : a))[0]
const quality = () => ['Performance', 'Balanced', 'High'][g.save.quality]
let last, gps
export function show() {
  let el = '',
    menu = g.menu,
    save = g.save
  last = menu
  if (menu === 'home') {
    el =
      '<div id="intro"><div class="brand"><div class="tag"><i></i> MUMBAI <em></em> INDIA</div><h1>MARINE<br><span>DRIVE</span></h1></div><nav>' +
      btn('free', 'Free roam', 'play', true) +
      btn('events', 'Race series', 'race') +
      btn('training', 'Movement practice', 'person') +
      btn('help', 'Controls', 'controls') +
      '</nav></div><div class="credits"><button data-act="credits">Credits</button><span></span>© OpenStreetMap contributors</div>'
  } else if (menu === 'pause') {
    el =
      label('Paused', area()) +
      btn('resume', 'Resume', 'play', true) +
      btn('map', 'City map', 'map') +
      btn('events', 'Race series', 'race') +
      btn('garage', 'Garage', 'garage') +
      btn('help', 'Controls', 'controls') +
      (g.job || g.race ? btn('leave', 'Leave event', 'back') : '') +
      btn('home', 'Main menu', 'back')
  } else if (menu === 'events') {
    el =
      label('Race series', save.wins.length + ' / 3 won') +
      '<div class="events">' +
      events
        .map(
          (r, i) =>
            '<button data-act="race' +
            i +
            '"><b class="num">' +
            (save.wins.includes(i) ? icon('check', 26) : '0' + (i + 1)) +
            '</b><div><strong>' +
            r.name +
            '</strong><p>' +
            r.desc +
            ' · ' +
            (abs(r.to - r.from) / 1000).toFixed(2) +
            ' km</p><small>' +
            money(r.prize) +
            (save.times[i] ? ' &nbsp; BEST ' + save.times[i].toFixed(2) + ' s' : '') +
            '</small></div>' +
            icon('play', 18) +
            '</button>',
        )
        .join('') +
      '</div><p>Beat both rivals. Drive through the gold gates on the left carriageway. Starting a race replaces your current activity.</p>' +
      back()
  } else if (menu === 'help') {
    el =
      label('Controls', 'Keyboard  /  Mouse') +
      '<div class="columns"><div><h3>Driving</h3>' +
      keys([
        ['Accelerate & brake', 'W / S'],
        ['Steer', 'A / D'],
        ['Nitro', 'Shift'],
        ['Handbrake', 'Space'],
        ['Horn', 'H'],
        ['Enter vehicle or get out', 'E / F'],
      ]) +
      '</div><div><h3>On foot</h3>' +
      keys([
        ['Walk & sprint', 'WASD / Shift'],
        ['Crouch & injured run', 'C / H'],
        ['Jump & talk', 'Space / E'],
        ['Pistol / SMG / Rifle', '1 / 2 / 3'],
        ['Prone', 'Z'],
        ['Holster & reload', 'Q / R'],
        ['Aim & fire', 'RMB / LMB'],
        ['Turn', '← / →'],
      ]) +
      '</div></div><h3>World</h3>' +
      keys([
        ['Map / races / garage', 'M / T / G'],
        ['Enter nearby stadium / return to car', 'J / E'],
        ['Camera in car / on foot', 'C / V'],
        ['Day or night', 'N'],
        ['Recover car / pause', 'X / P or Esc'],
      ]) +
      '<p>Click the game to capture the mouse. Move it to look around. Press Esc to release it. Arrow keys also drive. Race times and purchases save locally.</p><button class="setting" data-act="quality">Graphics &nbsp; ' +
      quality() +
      ' ↻</button>' +
      back()
  } else if (menu === 'map') {
    el =
      label('City map', area()) +
      '<div class="atlas"><canvas id="atlas" width="660" height="820"></canvas><div><h3>Fast travel</h3>' +
      places
        .map(
          ([name], i) =>
            '<button class="place" data-act="go' + i + '"><b>0' + (i + 1) + '</b>' + name + '</button>',
        )
        .join('') +
      '<button class="place gold" data-act="mygarage">P &nbsp; My Garage</button><h3>Enter stadium on foot</h3><button class="place" data-act="visit3">Enter Wankhede Stadium</button><button class="place" data-act="visit1">Enter Brabourne Stadium</button><p>Travel ends your current activity.</p></div></div>' +
      back()
  } else if (menu === 'garage') {
    el =
      label('Garage', money(save.cash) + ' balance') +
      btn('collection', 'My Garage · Return vehicles', 'garage') +
      '<div class="fleet">' +
      cars
        .map(
          (a, i) =>
            '<button class="place ' +
            (i === save.vehicle ? 'selected' : '') +
            '" data-act="car' +
            i +
            '" ' +
            (i > save.wins.length ? 'disabled' : '') +
            '>' +
            a.name +
            '<small>' +
            (i > save.wins.length
              ? 'Win ' + i + (i === 1 ? ' race' : ' races')
              : i === save.vehicle
                ? 'Selected'
                : 'Drive') +
            '</small></button>',
        )
        .join('') +
      '</div><h3>Paint · ' +
      paints[save.paint][0] +
      '</h3><div class="paints">' +
      paints
        .map(
          ([name, c], i) =>
            '<button title="' +
            name +
            '" aria-label="' +
            name +
            '" style="background:' +
            c +
            '" class="' +
            (i === save.paint ? 'chosen' : '') +
            '" data-act="paint' +
            i +
            '"></button>',
        )
        .join('') +
      '</div><h3>Engine · Level ' +
      save.level +
      ' / 3</h3><p>Top speed &nbsp; ' +
      round((cars[save.vehicle].top + save.level * 3) * 3.6) +
      ' km/h &nbsp; + nitro</p>' +
      (save.level < 3
        ? btn(
            'upgrade',
            save.cash >= (save.level + 1) * 2000
              ? 'Upgrade · ' + money((save.level + 1) * 2000)
              : 'Need ' + money((save.level + 1) * 2000 - save.cash) + ' more',
            'garage',
            true,
          )
        : '<p>All engine upgrades installed</p>') +
      back()
  } else if (menu === 'talk') {
    let n = g.speaker
    el =
      label(n.name, 'Promenade  /  ' + area()) +
      '<p class="say">“' +
      [
        'My friend has left a parcel with me. Can you get it across town before the clock runs out?',
        'There’s a target challenge down at Chowpatty. Six targets, fifty seconds. Want to try?',
        'I come for a run here every evening. The view across the bay is worth the trip.',
        'You can see Wankhede’s floodlights from here. Race the seafront and you’ll pass both stadiums.',
        'The lights along the curve look like a necklace after sundown. Have you seen it at night?',
      ][n.id % 5] +
      '”</p>' +
      btn('courier', 'Take a delivery · ₹2,100', 'map', true) +
      btn('gallery', 'Beach range · ₹1,450', 'pin') +
      btn('events', 'Find a race', 'race') +
      back()
  } else if (menu === 'result') {
    let r = g.result
    el =
      label(r.title, r.win ? 'Event complete' : 'Event over') +
      '<p class="say">' +
      r.detail +
      '</p><h3>' +
      (r.pay > 0 ? '+ ' : r.pay < 0 ? '− ' : '') +
      money(abs(r.pay)) +
      ' &nbsp; • &nbsp; ' +
      money(save.cash) +
      ' balance</h3>' +
      (save.wins.length === 3 && r.win
        ? '<p class="gold">Marine Drive champion · All three races won</p>'
        : '') +
      btn('resume', 'Free roam', 'play', true) +
      (r.retry !== undefined
        ? btn('race' + r.retry, 'Race again', 'race')
        : r.again === 'gallery'
          ? btn('gallery', 'Try the range again', 'pin')
          : '') +
      btn('events', 'Race series', 'race') +
      btn('garage', 'Garage', 'garage')
  } else if (menu === 'collection') {
    el =
      label('My Garage', 'Wankhede  /  Private parking') +
      btn('mygarage', 'Visit parking lot', 'map', true) +
      '<h3>Return to assigned space</h3>' +
      collection
        .map((a, i) => (a.top ? btn('park-' + i, '0' + (i + 1) + '   ' + a.name, 'back') : ''))
        .join('') +
      '<p>Returning your active vehicle leaves you on foot. Visiting the lot ends the current activity.</p>' +
      back()
  } else if (menu === 'credits') {
    el =
      label('Credits') +
      '<h3>Vehicles</h3><p>Converted to game scale, simplified, recoloured and rigged. Each adaptation retains the source licence.</p>' +
      collection
        .map(
          (a) =>
            '<details><summary>' +
            a.name +
            '</summary><pre>' +
            a.credit.replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
            '</pre></details>',
        )
        .join('') +
      '<p>Original open-world driving game built with Three.js. The streets and many building footprints come from © OpenStreetMap contributors, ODbL. The district is an artistic reconstruction.</p><p>Leonard and the player animations are from your Mixamo files. Cars by Mint, animals by Quaternius, and scenery, equipment and textures by Poly Haven, CC0.</p><p>Casual People by vinish.dev, CC BY 4.0. Barlow and Barlow Condensed by Jeremy Tribby, SIL Open Font License.</p><p>Detailed credits, licenses and the map extract are in the game folder.</p>' +
      back()
  }
  if (menu) {
    let controls =
      small('night', night.value ? 'Daylight' : 'Night drive', night.value ? 'moon' : 'sun') +
      small('sound', save.sound ? 'Mute' : 'Enable sound', save.sound ? 'volume' : 'mute') +
      small('fullscreen', 'Fullscreen', 'full')
    ui.innerHTML =
      '<div class="screen ' +
      menu +
      '"><div class="tools">' +
      controls +
      '</div>' +
      (menu === 'home' ? el : '<section>' + el + '</section>') +
      '</div>'
    if (menu === 'map') drawMap(document.querySelector('#atlas'), true)
  } else {
    ui.innerHTML =
      '<div id="hud"><div id="loc"></div><div id="cash"></div><div id="target"></div><div id="notice"></div><div id="center"></div><div id="mini"><canvas id="gps" width="350" height="350"></canvas><div id="bars"></div></div><div id="hints"></div><div id="speed"></div><div id="cross"></div><div id="damage"></div></div>'
    gps = document.querySelector('#gps')
    gps.tick = -1
  }
}
function drawMap(canvas, full = false) {
  let c = canvas.getContext('2d'),
    w = canvas.width,
    h = canvas.height,
    p = playerPos(),
    r = g.road,
    scale = full ? 0.212 : g.tour ? 0.92 : g.driving ? 1.22 : 2.7
  c.fillStyle = '#103547'
  c.fillRect(0, 0, w, h)
  c.save()
  if (full) {
    c.translate(365, 416)
    c.scale(scale, scale)
  } else {
    c.translate(w / 2, h / 2)
    c.scale(scale, scale)
    c.rotate(-g.yaw)
    c.translate(-p.x, -p.z)
  }
  let path = (pts) => {
    c.beginPath()
    for (let [x, z] of pts) c.lineTo(x, z)
  }
  let coast = []
  for (let s = 0; s < end; s += 24) {
    let a = route(s, shore(s))
    coast.push([a.x, a.z])
  }
  path([...coast, [-820, -2000], [1800, -2100], [1800, 2000], [400, 1910], [-225, 1610]])
  c.fillStyle = '#262a30'
  c.fill()
  c.lineCap = 'round'
  c.lineJoin = 'round'
  c.strokeStyle = '#535760'
  for (let [pts, width] of map.roads) {
    if (!full && hypot(pts[0][0] - p.x, pts[0][1] - p.z) > 390) continue
    path(pts)
    c.lineWidth = width + (full ? 2 : 0)
    c.stroke()
  }
  for (const venue of venues) {
    const { x, z } = venue
    c.beginPath()
    c.arc(x, z, venue.r - 15, 0, 2 * PI)
    c.fillStyle = '#47675d'
    c.fill()
    c.lineWidth = 30
    c.strokeStyle = '#839597'
    c.stroke()
    if (!full) {
      for (const i of venue.gates) {
        const a = radial(venue, i, 70),
          b = radial(venue, i, venue.r + 3)
        path([
          [a.x, a.z],
          [b.x, b.z],
        ])
        c.lineWidth = 10
        c.strokeStyle = '#ffd32d'
        c.stroke()
      }
    }
  }
  path(map.route)
  c.strokeStyle = '#e2dfc9'
  c.lineWidth = full ? 25 : 24
  c.stroke()
  path(map.route)
  c.strokeStyle = '#383a45'
  c.lineWidth = full ? 7 : 2
  c.stroke()
  if (g.goal) {
    path(map.route.slice(floor(min(r.s, project(g.goal).s) / 6), floor(max(r.s, project(g.goal).s) / 6) + 1))
    c.lineWidth = full ? 13 : 6
    c.strokeStyle = '#ffd22d'
    c.stroke()
  }
  function dot(v, color, r) {
    c.beginPath()
    c.arc(v.x, v.z, r / scale, 0, PI * 2)
    c.fillStyle = color
    c.fill()
  }
  if (full) {
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold 92px Arial'
    places.forEach(([name, s], i) => {
      let q = route(s, 124)
      dot(q, '#ffd32d', 19)
      c.fillStyle = '#101318'
      c.fillText(i + 1, q.x, q.z)
    })
    c.fillStyle = '#71a8bd'
    c.font = 'italic 92px Georgia'
    c.fillText('Arabian Sea', -855, 120)
  } else {
    for (let n of g.npcs) if (n.root.visible) dot(n.root.position, '#78e9d3', 4.8)
    for (let o of g.rivals) if (o.o.visible) dot(o.o.position, '#ff8559', 7)
    for (const o of g.patrol) if (o.visible) dot(o.position, '#f95353', 9)
    if (g.goal) dot(g.goal, '#ffd12a', 11)
    if (!g.driving) dot(g.auto.position, 'white', 8)
  }
  if (full || dist(lot, p) < 150 / scale) {
    c.save()
    c.translate(lot.x, lot.z)
    if (!full) c.rotate(g.yaw)
    c.scale(1 / scale, 1 / scale)
    if (full) {
      c.strokeStyle = '#55ecdc'
      c.lineWidth = 3
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(-88, -39)
      c.stroke()
      c.translate(-93, -42)
    }
    c.fillStyle = '#28d2be'
    c.fillRect(-14, -14, 28, 28)
    c.fillStyle = '#0b2031'
    c.font = 'bold 22px Arial'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText('P', 0, 1)
    if (full) {
      c.fillStyle = '#071b27'
      c.fillRect(-153, -14, 139, 28)
      c.fillStyle = '#98fff4'
      c.fillText('My Garage', -84, 1)
    }
    c.restore()
  }
  c.translate(p.x, p.z)
  c.rotate(g.yaw)
  c.scale(1 / scale, 1 / scale)
  path([
    [0, -17],
    [13, 14],
    [0, 9],
    [-13, 14],
    [0, -17],
  ])
  c.fillStyle = '#ffcd17'
  c.strokeStyle = '#09131c'
  c.lineWidth = 4
  c.stroke()
  c.fill()
  c.restore()
}
const html = (id, v) => {
  let el = document.getElementById(id)
  if (el.old !== v) {
    el.innerHTML = v
    el.old = v
  }
}
export function hud() {
  if (last !== g.menu) show()
  if (g.menu) return
  let s = g.save,
    r = g.race,
    j = g.job,
    car = g.driving,
    speed = round(abs(g.speed) * 3.6),
    aim = g.weapon > 0
  if (g.time - gps.tick > 0.073) {
    drawMap(gps)
    gps.tick = g.time
  }
  html('loc', icon('pin', 18) + '<div><small>MUMBAI</small>' + area() + '</div>')
  html(
    'cash',
    (g.heat
      ? '<b class="heat">' +
        '★'.repeat(Math.ceil(g.heat / 12)) +
        ' &nbsp; ' +
        (g.dispatch?.hidden > 0
          ? 'Hidden'
          : g.dispatch?.units.length
            ? 'Pursuit'
            : Math.max(0, Math.ceil(g.dispatch.due - g.time)) + 's') +
        '</b>'
      : '') + money(s.cash),
  )
  let msg = '',
    center = '',
    hints = ''
  if (r) {
    msg =
      '<strong>' +
      g.position +
      ' <small>/ 3</small></strong> &nbsp; GATE ' +
      r.next +
      ' / ' +
      r.count +
      ' &nbsp; · &nbsp; ' +
      max(0, r.time).toFixed(1) +
      ' s'
    if (r.time < 0.7) center = r.time < 0 ? Math.ceil(-r.time) : 'GO'
    if (g.goal && (project(g.goal).s - g.road.s) * r.sign < -9)
      msg = 'Missed gate &nbsp; ' + key('X') + ' Recover'
  } else if (j)
    msg =
      (j.type === 'gallery' ? 'TARGETS &nbsp; ' + j.count + ' / 6' : 'DELIVERY') +
      ' &nbsp; · &nbsp; ' +
      Math.ceil(j.time) +
      ' s'
  if (g.time < g.until && !r) msg = g.notice
  const nearby = entrance()
  if (!msg && nearby && (!car || abs(g.speed) <= 4) && !aim)
    msg = key('J') + ' Enter ' + nearby.name + ' Stadium'
  if (!msg && !j && !g.tour && s.wins.length === 3) msg = 'Marine Drive champion'
  html('notice', msg)
  html('center', center)
  if (g.goal && !center) {
    let l = round(dist(playerPos(), g.goal)),
      p = g.goal.clone().setY(5.6).project(camera)
    let target = document.getElementById('target')
    target.style.left = clamp(50 + 50 * p.x, 10, 90) + '%'
    target.style.top = clamp(50 - 50 * p.y, 22, 73) + '%'
    html('target', (p.z > 1 ? '↶ &nbsp; ' : '') + (l > 1000 ? (l / 1000).toFixed(2) + ' km' : l + ' m'))
  } else html('target', '')
  const vehicle = !car && !g.talk ? closest(g, playerPos()) : null
  if (car)
    hints = r
      ? key('Shift') + ' Nitro ' + key('X') + ' Recover gate'
      : abs(g.speed) < 4
        ? g.auto.userData.spec?.bike
          ? key('W') + ' Ride ' + key('E') + ' Dismount ' + key('C') + ' Camera'
          : key('W') + ' Drive ' + key('E') + ' Exit ' + key('T') + ' Race'
        : key('Shift') + ' Nitro ' + key('Space') + ' Brake'
  else
    hints =
      (g.talk ? key('E') + ' Talk to ' + g.talk.name + ' ' : '') +
      (vehicle
        ? key('E') +
          (vehicle.userData.spec?.bike ? ' Ride ' : ' Enter ') +
          (vehicle.userData.spec?.name || 'car') +
          ' '
        : '') +
      (aim
        ? key('Z') + ' Prone ' + key('R') + ' Reload ' + key('Q') + ' Holster'
        : key('1') + ' Pistol ' + key('2') + ' SMG ' + key('3') + ' Rifle')
  if (g.tour && !car) hints = key('E') + ' Return to car ' + key('V') + ' Camera'
  const m = g.boarding
  html(
    'hints',
    m
      ? m.bike
        ? m.enter
          ? 'Mounting Harley'
          : 'Dismounting'
        : m.enter
          ? 'Getting in'
          : 'Getting out'
      : hints + ' ' + key('M') + ' Map ' + key('P') + ' Menu',
  )
  html('bars', '<i style="width:' + clamp(g.health, 0, 100) + '%"></i>')
  html(
    'speed',
    car
      ? '<div class="dial"><b>' +
          (g.speed < -0.4 ? 'R' : speed < 1 ? 'N' : min(6, 1 + floor(speed / 39))) +
          '</b><strong>' +
          String(speed).padStart(3, '0') +
          '</strong> KM/H</div><div class="nitro"><i style="width:' +
          g.boost +
          '%"></i></div><small>NITRO</small>' +
          (g.auto.userData.damage
            ? '<div class="condition">CONDITION &nbsp; ' +
              (100 - g.auto.userData.damage) +
              '%' +
              (speed < 2 && !r ? ' &nbsp; ' + key('R') + ' Repair' : '') +
              '</div>'
            : '')
      : aim
        ? '<h3>' +
          ['', 'Pistol', 'SMG', 'Bolt action'][g.weapon] +
          '</h3><div class="dial">' +
          (g.reload ? 'RELOADING' : '<strong>' + g.ammo[g.weapon] + '</strong> / ' + capacity[g.weapon]) +
          '</div>'
        : '',
  )
  document.getElementById('cross').style.display = aim ? 'block' : 'none'
  document.getElementById('damage').style.opacity = clamp(g.damage, 0, 1)
}
