import { bench } from './bench.js'
import { studio } from './studio.js'
import { makeTweezers } from './tweezers.js'
import { studioLight, macroLens } from './studio.js'
import './style.css'
import * as T from 'three'
import { buildWatch } from './watch.js'
import { pi, group } from './metal.js'
const $ = (id) => document.getElementById(id)
const canvas = $('scene'),
  socket = $('socket')
const film = new URLSearchParams(location.search).has('film')
const sounds = import.meta.glob('./audio/*.wav', { eager: true, query: '?url', import: 'default' })
const audio = {}
for (const [file, url] of Object.entries(sounds))
  audio[file.split('/').pop().split('.')[0]] = new Audio(url)
let tool,
  keyLight,
  lens,
  shownCharge = 0,
  previousTime = 0
let muted = false,
  synced = false,
  seatTimer
function fx(name, rate = 1) {
  if (muted || film || document.hidden) return
  const sound = audio[name]
  sound.currentTime = 0
  sound.playbackRate = rate
  sound.play().catch(() => {})
}
const names = [
  'Mainspring barrel',
  'Centre wheel',
  'Third wheel',
  'Fourth wheel',
  'Watch hands',
  'Wind the crown',
  'In motion',
]
const descriptions = [
  'Drag the brass barrel from the tray to the glowing socket.',
  'Fit the five-spoke wheel on the central pivot.',
  'Mesh the steel wheel with the centre wheel.',
  'Seat the small brass wheel beside the crown.',
  'Press the hands onto the centre pin.',
  'Slide the crown up and down, or tap three times to start the watch.',
  'The balance swings four beats a second. Inspect the movement up close.',
]
const trayButtons = names.slice(0, 5).map((name, i) => {
  $('tray').append(document.createElement('div'))
  const btn = document.createElement('button')
  btn.title = name
  btn.setAttribute('aria-label', name)
  $('tools').append(btn)
  return btn
})
let M, rig, scene, camera, renderer, model
let step = 0,
  charge = 0,
  started = 0,
  drag = null,
  returning = null,
  selected = false,
  orbit = false,
  inspect = false
let mobile,
  unit,
  tick = 0,
  now = 0,
  raf = 0,
  rotX = 0,
  rotY = 0,
  last = 0,
  view = 0
let homes = [],
  scales = [],
  landed = [],
  messageTimer
let loupe = 0,
  focusX = 0,
  focusY = 0
const V = (x, y, z = 0) => new T.Vector3(x, y, z)
const clamp = (n, min, max) => Math.min(max, Math.max(min, n))
const mix = (a, b, t) => a + (b - a) * t

function update() {
  clearTimeout(messageTimer)
  document.body.classList.toggle('final', step >= 5)
  document.body.classList.toggle('inspect', inspect)
  $('step').textContent = step === 6 ? 'ASSEMBLY COMPLETE' : 'STEP 0' + (step + 1) + ' / 06'
  $('title').textContent = names[step]
  $('info').textContent = synced
    ? 'Your watch is keeping local time. Orbit to see the movement from a different angle.'
    : descriptions[step]
  if (orbit) $('info').textContent = 'Drag the watch to rotate it. Choose Back to return to the bench.'
  $('progress').innerHTML = Array.from(
    { length: 6 },
    (_, i) => '<i class="' + (i < step || (i === step && step < 5) ? 'on' : '') + '"></i>',
  ).join('')
  $('action').hidden = step < 5 || orbit
  $('sync').hidden = step !== 6 || orbit
  $('sync').textContent = synced ? 'Local time ✓' : 'Use local time'
  $('sync').setAttribute('aria-pressed', String(synced))
  $('action').textContent = step === 6 ? 'Build again' : 'Wind · ' + Math.round(charge * 100) + '%'
  $('tilt').lastChild.textContent = orbit ? 'Back' : 'Orbit'
  $('tilt').setAttribute('aria-pressed', String(orbit))
  $('zoom').setAttribute('aria-pressed', String(inspect))
  $('zoom').lastChild.textContent = inspect ? 'Back' : 'Inspect'
  for (const [i, b] of trayButtons.entries()) {
    b.disabled = i !== step || orbit
    b.className = i === step ? 'active' : i < step ? 'done' : ''
    b.setAttribute('aria-pressed', String(i === step && selected))
  }
  socket.setAttribute('aria-label', step === 5 ? 'Turn crown' : 'Fit ' + names[step])
  socket.classList.toggle('ready', selected)
  $('hint').hidden = !inspect
  $('hint').textContent = loupe ? 'Tap to pull back' : 'Tap a detail to magnify · Drag to orbit'
  canvas.style.cursor = inspect ? (loupe ? 'zoom-out' : 'zoom-in') : orbit ? 'grab' : 'default'
  draw()
}
function resize() {
  const w = innerWidth,
    h = innerHeight
  mobile = w / h < 1.1
  document.body.classList.toggle('mobile', mobile)
  unit = film
    ? h / 9
    : mobile
      ? Math.min(w / 7.9, (h * 0.479) / 7.5)
      : Math.min((w * 0.526) / 7.5, (h * 0.76) / 7.4)
  camera.left = -w / unit / 2
  camera.right = -camera.left
  camera.top = h / unit / 2
  camera.bottom = -camera.top
  camera.updateProjectionMatrix()
  renderer.setSize(w, h, false)
  const cell = mobile ? Math.min(w * 0.155, h * 0.1) : Math.min(w * 0.084, h * 0.122)
  const pad = cell * 0.155,
    gap = cell * 0.105,
    length = cell * 5 + 4 * gap + pad * 2,
    thickness = cell + 2 * pad
  const left = mobile ? (w - length) / 2 : w * 0.864 - thickness / 2,
    top = mobile ? h * 0.825 - thickness / 2 : (h - length) / 2
  for (const el of [$('tray'), $('tools')]) {
    el.style.cssText =
      'left:' +
      left +
      'px;top:' +
      top +
      'px;--pad:' +
      pad +
      'px;--gap:' +
      gap +
      'px;--cell:' +
      cell +
      'px;'
  }
  homes = trayButtons.map((_, i) =>
    V(
      (left + pad + cell / 2 + (mobile ? i * (cell + gap) : 0) - w / 2) / unit,
      (h / 2 - top - pad - cell / 2 - (mobile ? 0 : i * (cell + gap))) / unit,
      0.4,
    ),
  )
  scales = [0.88, 0.56, 0.64, 0.48, 2.52].map((r, i) => (cell * (i === 4 ? 0.52 : 0.382)) / (unit * r))
  draw()
}
function project(v) {
  const pt = rig.localToWorld(v.clone()).project(camera)
  return { x: (0.5 + 0.5 * pt.x) * innerWidth, y: (0.5 - 0.5 * pt.y) * innerHeight }
}
function moveSocket() {
  socket.hidden = step === 6 || inspect || orbit || film
  if (socket.hidden) return
  const p = project(step === 5 ? V(3.47, 0) : model.slots[step])
  const size = Math.max(42, unit * (step === 5 ? 0.96 : step === 4 ? 0.72 : M.cw_radius(step) * 1.84))
  Object.assign(socket.style, {
    left: p.x + 'px',
    top: p.y + 'px',
    width: size + 'px',
    height: size + 'px',
  })
}
function animate(t, movie) {
  const { pieces, pointers, shadows, rotor, crown, slots } = model
  let seconds = step === 6 ? t - started : 0,
    power = charge
  if (movie) {
    seconds = t < 2.1 ? t + 2 : Math.max(0, t - 17)
    power = M.cw_roll(t)
    filmCamera(t)
  } else {
    rig.rotation.set(-0.112 + rotX, rotY, 0)
    const extra = Math.max(0, view - 1)
    rig.position.set(
      (mobile ? 0 : (innerWidth * 0.008) / unit) - focusX * extra,
      (mobile ? (-innerHeight * 0.016) / unit : 0) - focusY * extra,
      0,
    )
    rig.scale.setScalar(1 + Math.min(view, 1) * (mobile ? 0.046 : 0.14) + extra * 1.22)
    if (seconds > 0 && Math.floor(seconds * 4) > tick) {
      tick = Math.floor(seconds * 4)
      fx('tick', tick % 2 ? 0.91 : 1)
    }
  }
  if (!movie) {
    const dt = Math.min(0.05, Math.max(0, t - previousTime))
    previousTime = t
    shownCharge = mix(shownCharge, charge, 1 - Math.exp(-dt * 13))
    if (Math.abs(shownCharge - charge) < 0.00025) shownCharge = charge
    power = shownCharge
  }
  crown.rotation.x = power * 5.32
  model.winder.rotation.z = -power * 1.72
  model.band.visible = movie || inspect || (!mobile && !orbit)
  model.glass.visible = movie ? t < 2.1 || t >= 17 : step === 6
  model.glass.material.uniforms.reveal.value = movie ? 1 : Math.min(1, seconds * 3)
  rotor(M.cw_angle(4, seconds), seconds)
  rig.updateMatrixWorld()
  let moving = !movie && shownCharge !== charge
  for (let i = 0; i < 5; i++) {
    const p = pieces[i]
    const fraction = movie ? M.cw_movie(i, t) : i < step ? M.cw_seat(t - landed[i].time) : 0
    const inPlace = fraction >= 1
    if (i < 4) shadows[i].material.opacity = movie && t < 2.1 ? 1 : fraction
    p.visible = movie ? t >= 2.1 + i * 1.9 || t < 2.1 : inPlace || (!inspect && view < 0.98) || i < step
    if (i === 4) {
      const clock = synced ? new Date() : null
      const local = clock
        ? clock.getHours() * 3600 +
          clock.getMinutes() * 60 +
          clock.getSeconds() +
          clock.getMilliseconds() / 1000
        : 0
      pointers.forEach(
        (ptr, k) => (ptr.rotation.z = clock ? M.cw_time(k, local) : M.cw_angle(5 + k, seconds)),
      )
    }
    p.rotation.set(0, 0, i === 4 ? 0 : M.cw_angle(i, seconds))
    if (inPlace || (movie && (t < 2.1 || i === 4))) {
      p.position.copy(slots[i])
      p.scale.setScalar(1)
    } else if (movie) {
      const elapsed = t - 2.15 - i * 1.9
      const pose = (k) => M.cw_transfer(k, elapsed)
      p.position.copy(slots[i]).add(V(pose(0), pose(1), pose(2)))
      p.rotation.z += pose(3)
    } else {
      const movingPart = drag?.kind === 'piece' && i === step && drag.moved
      const home = homes[i].clone()
      if (i === 4) home.y += 0.36 * scales[i]
      // Start in screen coordinates, then carry in the plane of the dial.
      // Land vertically only after the bore is centred over the post.
      const start = i < step ? landed[i].from : movingPart ? drag.at : home
      const from = start.clone().applyMatrix4(rig.matrixWorld.clone().invert())
      let pickup = movingPart ? pickupAmount(drag, t) : 0
      if (returning && i === step) {
        const progress = M.cw_seat((t - returning.time) * 1.8)
        from.lerp(returning.at.clone().applyMatrix4(rig.matrixWorld.clone().invert()), 1 - progress)
        pickup = returning.pickup * (1 - progress)
        if (progress === 1) returning = null
        else moving = true
      }
      if (movingPart && pickup < 1) moving = true
      const s = i < step ? landed[i].scale : mix(scales[i], 1, pickup)
      const approach = M.cw_seat((t - (landed[i]?.time ?? t)) * 1.55)
      p.position.copy(from).lerp(slots[i], approach)
      p.scale.setScalar(mix(s, 1, approach))
      const q = rig.quaternion.clone().invert()
      q.slerp(new T.Quaternion(), approach)
      p.quaternion.premultiply(q)
      if (i < step) {
        const lift = Math.max(from.z, 1.11)
        p.position.z = mix(from.z, lift, Math.min(1, approach * 3))
        p.position.z = mix(p.position.z, slots[i].z, M.cw_seat((t - landed[i].time - 0.27) * 1.965))
        moving = true
      }
    }
  }
  if (movie) {
    const i = Math.floor((t - 2.1 + 1e-8) / 1.9)
    const elapsed = t - 2.15 - i * 1.9
    const pose = (k) => M.cw_transfer(k, elapsed)
    // Each hand is pressed onto its own level of the concentric arbor.
    pointers.forEach((hand, j) => {
      hand.visible = t < 2.1 || i >= 4 + j
      hand.position.set(0, 0, j * 0.06)
      if (i === 4 + j) {
        hand.position.add(V(2.35 * pose(0), 2.35 * pose(1), pose(2)))
        hand.rotation.z += pose(3)
      }
    })
    if (i >= 0 && i < 7) {
      const part = i < 4 ? pieces[i] : pointers[i - 4]
      tool(part, i, M.cw_radius(i), pose(4), pose(5))
    } else tool(null)
  }
  if (!movie) moveSocket()
  keyLight(renderer, scene)
  if (movie)
    lens(
      scene,
      camera,
      (t >= 9.7 && t < 15.33 ? 0.39 : 0.12) * rig.scale.x,
      clamp((rig.scale.x - 0.75) * 0.38, 0.05, 0.48),
      rig,
      seconds > 0 ? M.cw_angle(4, seconds + 0.006) - M.cw_angle(4, seconds - 0.006) : 0,
    )
  else renderer.render(scene, camera)
  return moving
}
function filmCamera(t) {
  const [x, y, z, rx, ry, rz, lift, opacity] = Array.from({ length: 8 }, (_, i) => M.cw_camera(i, t))
  rig.rotation.set(rx, ry, rz)
  rig.scale.setScalar(z)
  rig.position.copy(V(-x, -y, -0.18).applyQuaternion(rig.quaternion).multiplyScalar(z))
  rig.position.y += lift
  $('lens').style.opacity = 0
  $('endcard').style.opacity = opacity
}
function draw() {
  if (raf || film || !model) return
  raf = requestAnimationFrame((ms) => {
    raf = 0
    now = ms / 1000
    const delta = now - last
    last = now
    const target = inspect ? 1 + loupe : 0
    view = mix(view, target, 1 - Math.exp(-Math.min(0.045, delta) * 14))
    if (Math.abs(view - target) < 0.003) view = target
    const moving = animate(now, false)
    if (moving || view !== target || step === 6) draw()
  })
}
function reset() {
  clearTimeout(seatTimer)
  synced = false
  loupe = 0
  step = 0
  charge = 0
  shownCharge = 0
  tick = 0
  selected = inspect = orbit = false
  rotX = rotY = 0
  drag = null
  returning = null
  landed = []
  update()
}
function pickupAmount(d, t) {
  return clamp((t - d.since) / 0.14, 0, 1)
}
function returnToTray(d) {
  const time = performance.now() / 1000
  returning = { at: d.at, pickup: pickupAmount(d, time), time }
}
function seat(at, scale) {
  returning = null
  if (step >= 5) return
  const slot = model.slots[step]
  const next = M.cw_place(step, step, slot.x, slot.y)
  const from = at.clone()
  if (step === 4 && at === homes[step]) from.y += 0.36 * scale
  landed.push({ from, scale, time: performance.now() / 1000 })
  step = next
  selected = false
  seatTimer = setTimeout(() => fx('seat'), 480)
  update()
}
function wind(delta) {
  if (step !== 5) return
  const prev = charge
  charge = M.cw_wind(step, charge, delta)
  if (Math.floor(prev * 16) !== Math.floor(charge * 16)) fx('wind')
  if (charge >= 0.99999) {
    step = 6
    started = performance.now() / 1000
    fx('finish')
  }
  update()
}
function fit() {
  if (step === 5) wind(1)
  else if (step < 5) {
    fx('pick')
    seat(homes[step], scales[step])
  }
}
function begin(e, kind) {
  if (drag || e.button !== 0 || !e.isPrimary) return
  e.currentTarget.setPointerCapture(e.pointerId)
  drag = {
    kind,
    since: performance.now() / 1000,
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    last: e.clientY,
    rx: rotX,
    ry: rotY,
    at: V((e.clientX - innerWidth / 2) / unit, (innerHeight / 2 - e.clientY) / unit, 1.26),
    moved: false,
  }
  if (kind === 'piece') {
    returning = null
    fx('pick')
    selected = true
    update()
  }
}
function interact() {
  for (const btn of trayButtons) {
    btn.onpointerdown = (e) => begin(e, 'piece')
    btn.onclick = (e) => {
      if (!e.detail) fit()
    }
  }
  socket.onpointerdown = (e) => {
    if (step === 5) begin(e, 'wind')
  }
  socket.onclick = (e) => {
    if (!drag && (step < 5 || !e.detail)) fit()
  }
  canvas.onpointerdown = (e) => {
    if (orbit || inspect) begin(e, 'orbit')
  }
  window.addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId) return
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y
    if (!drag.moved && Math.hypot(dx, dy) > 5) {
      drag.moved = true
      drag.since = performance.now() / 1000
    }
    if (drag.kind === 'wind') {
      if (drag.moved) wind(Math.abs(e.clientY - drag.last) / Math.max(58, unit))
      drag.last = e.clientY
    } else if (drag.kind === 'orbit') {
      rotX = clamp(drag.rx + dy * 0.009, -0.93, 1.16)
      rotY = clamp(drag.ry + dx * 0.009, -1.16, 1.16)
    } else drag.at.set((e.clientX - innerWidth / 2) / unit, (innerHeight / 2 - e.clientY) / unit, 1.26)
    draw()
  })
  window.addEventListener('pointerup', (e) => {
    if (!drag || drag.id !== e.pointerId) return
    const d = drag
    drag = null
    if (d.kind === 'piece' && d.moved && step < 5) {
      const target = project(model.slots[step])
      const sx = (e.clientX - target.x) / unit,
        sy = (target.y - e.clientY) / unit
      const slot = model.slots[step]
      if (M.cw_place(step, step, slot.x + sx, slot.y + sy) > step) {
        seat(d.at, mix(scales[step], 1, pickupAmount(d, performance.now() / 1000)))
      } else {
        returnToTray(d)
        selected = false
        update()
        $('info').textContent = 'Almost. Line up the centre of the part with the glowing pivot.'
        messageTimer = setTimeout(update, 2300)
      }
    } else if (d.kind === 'wind' && !d.moved) wind(1)
    else if (d.kind === 'orbit' && inspect && !d.moved) {
      loupe = loupe ? 0 : 1
      if (loupe) {
        const maxX = Math.max(0, 6.64 - (innerWidth / unit) * 0.5)
        const maxY = Math.max(0, 7.15 - (innerHeight / unit) * 0.5)
        focusX = clamp(d.at.x * 2, -maxX, maxX)
        focusY = clamp(d.at.y * 2, -maxY, maxY)
      }
      update()
    }
    draw()
  })
  window.addEventListener('pointercancel', () => {
    if (drag?.kind === 'piece' && drag.moved) returnToTray(drag)
    drag = null
    selected = false
    update()
  })
  $('sound').onclick = () => {
    muted = !muted
    $('sound').setAttribute('aria-pressed', String(!muted))
    $('sound').setAttribute('aria-label', muted ? 'Enable sounds' : 'Mute sounds')
    fx('pick')
  }
  $('reset').onclick = reset
  $('sync').onclick = () => {
    synced = !synced
    fx('pick')
    update()
  }
  $('action').onclick = () => (step === 6 ? reset() : wind(1))
  $('help').onclick = () => document.querySelector('dialog').showModal()
  $('close').onclick = () => document.querySelector('dialog').close()
  $('tilt').onclick = () => {
    orbit = !orbit
    inspect = false
    if (!orbit) rotX = rotY = 0
    update()
  }
  $('zoom').onclick = () => {
    loupe = 0
    inspect = !inspect
    orbit = false
    if (!inspect) rotX = rotY = 0
    update()
  }
  window.onkeydown = (e) => {
    if (document.querySelector('dialog').open) return
    if (e.key === 'Escape') {
      inspect = orbit = selected = false
      rotX = rotY = 0
      drag = null
      update()
    }
    if (e.key === 'Enter' && e.target === document.body && !e.repeat && !drag && !inspect && !orbit)
      fit()
  }
  window.addEventListener('resize', resize)
}
async function boot() {
  if (film) document.body.classList.add('film')
  const binary = await fetch(new URL('./engine/movement.wasm', import.meta.url))
  if (!binary.ok) throw Error('Missing movement')
  M = (await WebAssembly.instantiate(await binary.arrayBuffer())).instance.exports
  M.__wasm_call_ctors?.()
  await Promise.all(
    ['Instrument Serif', 'IBM Plex Mono'].map((f) => document.fonts.load('16px "' + f + '"')),
  )
  renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: film })
  renderer.setPixelRatio(film ? 1 : Math.min(devicePixelRatio, 2))
  scene = new T.Scene()
  rig = group(scene)
  camera = new T.OrthographicCamera(-5, 5, 5, -5, 0.1, 80)
  camera.position.z = 30
  model = buildWatch(rig, M)
  if (film) {
    tool = makeTweezers(rig)
    bench(rig, studio)
  }
  keyLight = studioLight(rig, film)
  if (film) lens = macroLens(renderer, innerWidth, innerHeight)
  resize()
  update()
  if (film) {
    window.frame = (t) => animate(t, true)
    window.frame(0)
  } else interact()
  document.body.dataset.ready = 'true'
}
boot().catch((error) => {
  console.error(error)
  document.body.classList.toggle('mobile', innerWidth / innerHeight < 1.1)
  socket.hidden = true
  $('tools').hidden = true
  $('tray').hidden = true
  $('title').textContent = 'Unable to start'
  $('info').textContent = 'Check your connection and enable WebGL 2, then reload.'
})
