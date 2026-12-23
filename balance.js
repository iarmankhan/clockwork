import * as T from 'three'
import {
  pi,
  tau,
  group,
  mesh,
  disc,
  wire,
  ring,
  block,
  jewel,
  screw,
  extrude,
  batch,
  silver,
  steel,
  gold,
  bevel,
  bronze,
  dark,
  black,
  bridge,
  ruby,
} from './metal.js'

// Everything below is local to the balance staff. Heights, bottom to top:
// lever and escape wheel 0, roller .04, balance .07, hairspring .165, cock .22,
// regulator .28. The hour hand sweeps over at .39.
const cockAngle = -1.08

// Escapement line of centres: balance staff, pallet staff, escape staff.
const line = 0.085,
  palletAt = 0.93,
  escapeR = 0.25,
  escapeAt = palletAt + escapeR / Math.cos(pi / 6),
  pinR = 0.15,
  lift = 0.5,
  teeth = 15,
  beat = tau / teeth / 2,
  stone = beat * 0.75,
  leverAt = (a) => Math.atan2(pinR * Math.sin(a), palletAt - pinR * Math.cos(a)),
  leverMax = leverAt(lift)

const polar = (r, a) => [r * Math.cos(a), r * Math.sin(a)]
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x))
function outline(points, Kind = T.Shape) {
  const s = new Kind()
  points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)))
  s.closePath()
  return s
}
// A tapered strap: two round ends joined by their outer tangents.
function strap(ax, ay, ra, bx, by, rb) {
  const a = Math.atan2(by - ay, bx - ax),
    k = Math.acos((ra - rb) / Math.hypot(bx - ax, by - ay)),
    s = new T.Shape()
  s.absarc(ax, ay, ra, a + k, a - k + tau, false)
  s.absarc(bx, by, rb, a - k, a + k, false)
  s.closePath()
  return s
}

// Flat-ribbon Archimedean spring. The inner end turns with the collet, the outer
// end stays in the stud, and the coils swell or close to conserve ribbon length.
function hairspring(g, z, studAngle) {
  const n = 720,
    inner = 0.115,
    outer = 0.58,
    sweep = 11.35 * tau,
    start = studAngle - sweep,
    mean = (inner + outer) / 2,
    half = 0.0042,
    tall = 0.014
  const position = new Float32Array((n + 1) * 24),
    normal = new Float32Array((n + 1) * 24),
    index = []
  for (let i = 0; i < n; i++)
    for (let side = 0; side < 4; side++) {
      const a = i * 8 + side * 2,
        b = a + 8
      index.push(a, b, a + 1, b, b + 1, a + 1)
    }
  const geo = new T.BufferGeometry()
  geo.setIndex(index)
  for (const [name, data] of [
    ['position', position],
    ['normal', normal],
  ])
    geo.setAttribute(name, new T.BufferAttribute(data, 3).setUsage(T.DynamicDrawUsage))
  geo.boundingSphere = new T.Sphere(new T.Vector3(), outer + 0.05)
  mesh(g, geo, steel, 0, 0, z).name = 'hairspring'
  // Outer top, inner top, inner bottom, outer bottom.
  const corners = [
    [1, 1],
    [-1, 1],
    [-1, -1],
    [1, -1],
  ]
  let last
  function flex(angle) {
    if (angle === last) return
    last = angle
    const turn = sweep - angle,
      swell = 1.5 * mean * (sweep / turn - 1)
    let v = 0
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        a = start + angle + turn * u,
        r = inner + (outer - inner) * u + 4 * swell * u * (1 - u),
        slope = (outer - inner + 4 * swell * (1 - 2 * u)) / turn,
        c = Math.cos(a),
        s = Math.sin(a),
        l = Math.hypot(r, slope),
        nx = (r * c + slope * s) / l,
        ny = (r * s - slope * c) / l
      for (let side = 0; side < 4; side++)
        for (let end = 0; end < 2; end++) {
          const [w, h] = corners[(side + end) % 4]
          position[v] = r * c + nx * half * w
          position[v + 1] = r * s + ny * half * w
          position[v + 2] = tall * h
          const out = side === 1 ? -1 : side === 3 ? 1 : 0
          normal[v] = nx * out
          normal[v + 1] = ny * out
          normal[v + 2] = side === 0 ? 1 : side === 2 ? -1 : 0
          v += 3
        }
    }
    geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true
  }
  return { flex, start, inner, outer }
}

function balanceWheel(g, spring) {
  const rotor = group(g, 0, 0, 0.07)
  rotor.name = 'balance'
  ring(rotor, 0.865, 0.751, 0, 0.07, gold)
  wire(rotor, 0.852, 0.08, 0.008, bevel)
  wire(rotor, 0.762, 0.08, 0.006, bevel)
  wire(rotor, 0.807, 0.079, 0.003, bronze)
  for (let j = 0; j < 3; j++) {
    const a = (tau * j) / 3 + 0.3,
      arm = group(rotor)
    arm.rotation.z = a
    extrude(arm, strap(0.05, 0, 0.066, 0.75, 0, 0.034), 0.006, 0.03, gold, 0.006)
    block(arm, 0.52, 0.016, 0.006, bronze, 0.4, 0, 0.043, 0.002)
  }
  for (let i = 0; i < 15; i++) {
    const [x, y] = polar(0.807, (i * tau) / 15 + 0.1)
    screw(rotor, x, y, 0.079, i % 5 ? 0.029 : 0.036)
  }
  disc(rotor, 0.12, 0.026, 0.05, gold)
  wire(rotor, 0.108, 0.051, 0.006, bevel)
  disc(rotor, 0.03, 0.045, 0.23, steel)
  // Split collet, with the spring's inner end pinned to it.
  ring(rotor, 0.088, 0.03, 0.076, 0.034, silver, 0.006)
  const pin = group(rotor)
  pin.rotation.z = spring.start
  block(pin, 0.034, 0.03, 0.038, bevel, spring.inner - 0.012, 0, 0.095, 0.004)
  block(pin, 0.07, 0.007, 0.004, black, -0.06, 0, 0.117, 0.001)
  // Roller table and impulse jewel, hanging into the lever's fork.
  disc(rotor, 0.175, -0.021, 0.014, steel)
  disc(rotor, 0.011, -0.049, 0.05, ruby, ...polar(pinR, line))
  batch(rotor)
  return rotor
}

function balanceCock(g, spring, studAngle) {
  const cock = group(g)
  cock.name = 'cock'
  cock.rotation.z = cockAngle
  const face = new T.Shape()
  face.absarc(0, 0, 0.19, 0.75, tau - 0.75, false)
  face.bezierCurveTo(0.24, -0.075, 0.36, -0.12, 0.5, -0.17)
  face.bezierCurveTo(0.64, -0.225, 0.78, -0.235, 0.88, -0.19)
  face.bezierCurveTo(0.95, -0.155, 1.02, -0.15, 1.1, -0.135)
  face.absarc(1.1, 0, 0.135, -pi / 2, pi / 2, false)
  face.bezierCurveTo(1.02, 0.15, 0.95, 0.155, 0.88, 0.19)
  face.bezierCurveTo(0.78, 0.235, 0.64, 0.225, 0.5, 0.17)
  face.bezierCurveTo(0.36, 0.12, 0.24, 0.075, 0.139, 0.13)
  face.closePath()
  for (const y of [-1, 1]) {
    const hole = new T.Path()
    hole.moveTo(0.27, y * 0.034)
    hole.bezierCurveTo(0.33, y * 0.085, 0.41, y * 0.115, 0.485, y * 0.125)
    hole.bezierCurveTo(0.525, y * 0.115, 0.525, y * 0.04, 0.485, y * 0.034)
    hole.closePath()
    face.holes.push(hole)
  }
  extrude(cock, face, 0.22, 0.026, steel, 0.006)
  extrude(cock, face, 0.25, 0.006, bridge, 0.002)
  // The foot stands wholly outside the balance rim.
  disc(cock, 0.125, 0.06, 0.32, steel, 1.1)
  screw(cock, 1.1, 0, 0.257, 0.08)
  for (const y of [-0.12, 0.12]) {
    disc(cock, 0.021, 0.259, 0.008, bevel, 0.93, y)
    disc(cock, 0.012, 0.265, 0.004, steel, 0.93, y)
  }
  disc(cock, 0.155, 0.264, 0.016, silver)
  wire(cock, 0.143, 0.272, 0.006, bevel)
  jewel(cock, 0, 0, 0.283, 0.08)

  // Cut and blackened adjustment scale, with signs at its ends.
  const scale = (r, a, w, h, turn = 0) => {
    const mark = group(cock, ...polar(r, a), 0.2585)
    mark.rotation.z = a + turn
    block(mark, w, h, 0.002, black, 0, 0, 0, 0.0005)
  }
  for (let i = -6; i <= 6; i++)
    scale(0.765 - (i % 3 ? 0.009 : 0), i * 0.032, i % 3 ? 0.032 : 0.05, 0.005)
  for (let i = -12; i < 12; i++) scale(0.735, (i + 0.5) * 0.016, 0.004, 0.0122)
  for (const side of [-1, 1]) scale(0.83, side * 0.16, 0.006, 0.036)
  scale(0.83, 0.16, 0.036, 0.006)

  // Stud: a fixed post under the cock gripping the outermost coil.
  const stud = group(cock)
  stud.rotation.z = studAngle - cockAngle
  block(stud, 0.05, 0.04, 0.075, silver, spring.outer, 0, 0.182, 0.006)
  disc(stud, 0.03, 0.26, 0.012, bevel, spring.outer)
  block(stud, 0.045, 0.006, 0.003, black, spring.outer, 0, 0.267, 0.001)

  // Regulator: pointer over the scale, second arm carrying the curb pins.
  ring(cock, 0.19, 0.162, 0.264, 0.013, steel, 0.004)
  const index = group(cock)
  index.rotation.z = 0.045
  const pointer = outline([
    [0.18, -0.026],
    [0.6, -0.013],
    [0.722, 0],
    [0.6, 0.013],
    [0.18, 0.026],
  ])
  extrude(index, pointer, 0.267, 0.009, silver, 0.003)
  const curb = group(cock)
  curb.rotation.z = -0.5
  extrude(curb, strap(0.19, 0, 0.032, spring.outer, 0, 0.026), 0.267, 0.009, silver, 0.003)
  const before = studAngle - (cockAngle - 0.5),
    coil = spring.outer - ((spring.outer - spring.inner) * before) / (11.35 * tau)
  for (const side of [-1, 1]) disc(curb, 0.006, 0.211, 0.13, bevel, coil + side * 0.0125)
  batch(cock)
}

function escapement(g) {
  const pallet = polar(palletAt, line),
    axle = polar(escapeAt, line)
  // Fixed lower bearings, banking pins and a bridge clear of the going train.
  const fixed = group(g)
  fixed.name = 'escapement-bridge'
  for (const [x, y] of [pallet, axle]) {
    disc(fixed, 0.052, -0.07, 0.09, steel, x, y)
    disc(fixed, 0.017, 0.01, 0.09, steel, x, y)
  }
  for (const side of [-1, 1]) {
    const reach = 0.42,
      y = side * (reach * Math.sin(leverMax) + 0.03)
    const [x0, y0] = polar(palletAt - reach, line)
    disc(fixed, 0.011, -0.02, 0.1, bevel, x0 - y * Math.sin(line), y0 + y * Math.cos(line))
  }
  const foot = [axle[0] + 0.09, axle[1] - 0.36]
  for (const s of [strap(...pallet, 0.04, ...axle, 0.06), strap(...axle, 0.06, ...foot, 0.075)])
    extrude(fixed, s, 0.05, 0.016, steel, 0.004)
  disc(fixed, 0.07, -0.02, 0.15, steel, ...foot)
  screw(fixed, ...foot, 0.07, 0.048)
  jewel(fixed, ...pallet, 0.07, 0.025)
  jewel(fixed, ...axle, 0.07, 0.036)
  batch(fixed)

  const lever = group(g, ...pallet)
  lever.name = 'lever'
  const upper = [
    [-0.02, 0.018],
    [-0.69, 0.011],
    [-0.735, 0.036],
    [-0.786, 0.03],
    [-0.788, 0.016],
    [-0.763, 0.015],
  ]
  extrude(
    lever,
    outline([...upper, ...upper.map(([x, y]) => [x, -y]).reverse()]),
    0.002,
    0.022,
    steel,
    0.002,
  )
  // Pallet arms and stones are drawn about the escape staff in this frame.
  const span = escapeAt - palletAt,
    about = (r, a) => [span + r * Math.cos(a), r * Math.sin(a)]
  const arc = (r, a, b) => Array.from({ length: 25 }, (_, i) => about(r, a + ((b - a) * i) / 24))
  extrude(
    lever,
    outline([...arc(0.308, pi - 0.66, pi + 0.66), ...arc(0.272, pi + 0.66, pi - 0.66)]),
    0.002,
    0.022,
    steel,
    0.002,
  )
  disc(lever, 0.036, 0.015, 0.032, bevel)
  for (const side of [-1, 1]) {
    const lock = pi + (side * pi) / 6 - stone / 2
    extrude(
      lever,
      outline([
        about(escapeR + 0.0072, lock),
        about(escapeR - 0.0036, lock + stone),
        about(0.316, lock + stone),
        about(0.316, lock),
      ]),
      -0.002,
      0.032,
      ruby,
      0,
    )
  }
  batch(lever)

  const wheel = group(g, ...axle)
  wheel.name = 'escape-wheel'
  const rim = []
  for (let i = 0; i < teeth; i++) {
    const a = i * beat * 2
    for (const [r, back] of [
      [0.185, 0.29],
      [0.185, 0.15],
      [0.215, 0.075],
      [escapeR - 0.003, 0.01],
      [escapeR - 0.005, 0.045],
      [0.215, 0.13],
    ])
      rim.push(polar(r, a - back))
  }
  const face = outline(rim)
  face.holes.push(
    outline(
      Array.from({ length: 60 }, (_, i) => polar(0.153, (-i * tau) / 60)),
      T.Path,
    ),
  )
  extrude(wheel, face, 0.002, 0.018, gold, 0.002)
  for (let i = 0; i < 5; i++) {
    const arm = group(wheel)
    arm.rotation.z = (i * tau) / 5
    block(arm, 0.13, 0.018, 0.018, gold, 0.1, 0, 0.011, 0.003)
  }
  disc(wheel, 0.045, 0.013, 0.03, bevel)
  batch(wheel)

  const rest = line + pi - pi / 6 - stone / 2 - beat
  return (angle, seconds) => {
    lever.rotation.z = line - leverAt(clamp(angle, -lift, lift))
    // Each centre crossing unlocks one stone and advances half a tooth; the
    // supplied angle drives the action so pin, lever and wheel stay in phase.
    const count = Math.floor(seconds * 4 + 0.5),
      way = count % 2 ? -1 : 1,
      phase = clamp(((way * angle) / lift + 1) / 2, 0, 1)
    // Travel follows the lever, not the pin, so the stone faces stay conjugate.
    const travel = (1 + leverAt((phase * 2 - 1) * lift) / leverMax) / 2
    wheel.rotation.z = rest + beat * ((count % (teeth * 2)) + clamp((travel - 0.2) / 0.6, 0, 1))
  }
}

export function buildBalance(g) {
  const mechanism = group(g, -1.15, -1.05, 0.137)
  const base = group(mechanism)
  disc(base, 0.9, -0.08, 0.025, dark)
  for (let i = 0; i < 9; i++) wire(base, 0.2 + i * 0.08, -0.067, 0.003, bridge)
  disc(base, 0.075, -0.06, 0.025, bronze)
  wire(base, 0.064, -0.047, 0.006, bevel)
  batch(base)

  const studAngle = cockAngle + 0.2,
    spring = hairspring(mechanism, 0.165, studAngle),
    rotor = balanceWheel(mechanism, spring)
  balanceCock(mechanism, spring, studAngle)
  const escape = escapement(mechanism)

  function update(angle, seconds) {
    rotor.rotation.z = angle
    spring.flex(angle)
    escape(angle, seconds)
  }
  update(0, 0)
  return update
}
