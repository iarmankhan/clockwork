import * as T from 'three'
import {
  pi,
  tau,
  group,
  disc,
  wire,
  ring,
  block,
  jewel,
  screw,
  extrude,
  paint,
  shade,
  batch,
  silver,
  steel,
  gold,
  bevel,
  bronze,
  dark,
  black,
  bridge,
  navy,
  milk,
  red,
} from './metal.js'

function arcText(c, text, r, center, step) {
  c.save()
  c.rotate(center - ((text.length - 1) * step) / 2)
  for (const ch of text) {
    c.fillText(ch, 0, -r)
    c.rotate(step)
  }
  c.restore()
}
function chapter(g) {
  paint(
    g,
    6.1,
    6.1,
    0.42,
    (c) => {
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillStyle = '#ffedcd'
      c.font = '500 .134px "IBM Plex Mono"'
      for (let i = 0; i < 60; i++) {
        c.fillStyle = i % 5 ? '#b9b8a4' : '#f1cb85'
        c.fillRect(i % 5 ? -0.008 : -0.025, -2.962, i % 5 ? 0.016 : 0.05, i % 5 ? 0.076 : 0.157)
        if (i % 5 === 0) {
          c.fillStyle = '#fff4d8'
          c.save()
          c.translate(0, -2.672)
          c.rotate((-i * tau) / 60)
          c.fillText(String(i / 5 || 12), 0, 0)
          c.restore()
        }
        c.rotate(tau / 60)
      }
    },
    0,
    0,
    2048,
  )
}
function plate(g, d, mat, z = 0.06) {
  const shape = new T.Shape()
  shape.moveTo(...d[0])
  for (const point of d.slice(1)) shape.bezierCurveTo(...point)
  shape.closePath()
  extrude(g, shape, z - 0.05, 0.055, steel, 0.025)
  extrude(g, shape, z + 0.025, 0.018, mat, 0.006)
}
function housing(g) {
  // Separate case layers give the bezel and movement a deep, open profile.
  const metal = group(g)
  for (const x of [-1, 1])
    for (const y of [-1, 1]) {
      const lug = group(metal, x * 1.63, y * 2.88, -0.25)
      lug.rotation.z = -x * y * 0.15
      block(lug, 0.45, 1.31, 0.54, steel, 0, 0, 0, 0.115)
      block(lug, 0.345, 1.18, 0.27, silver, 0, 0, 0.174, 0.095)
      block(lug, 0.05, 0.9, 0.03, bridge, -x * 0.134, 0, 0.306)
    }
  for (const y of [-1, 1]) {
    const pin = group(metal, 0, y * 3.326, -0.27)
    pin.rotation.y = pi / 2
    disc(pin, 0.046, 0, 3.55, steel)
  }
  disc(metal, 3.22, -0.28, 0.6, dark)
  ring(metal, 3.22, 2.96, -0.41, 0.63, steel, 0.04)
  ring(metal, 3.18, 2.98, 0.24, 0.135, silver, 0.045)
  wire(metal, 3.2, 0.31, 0.033, steel)
  wire(metal, 3.13, 0.398, 0.024, silver)
  wire(metal, 3.02, 0.405, 0.027, black)
  ring(metal, 2.986, 2.524, 0.13, 0.255, dark, 0.009)
  wire(metal, 2.978, 0.401, 0.013, bevel)
  wire(metal, 2.55, 0.392, 0.019, gold)
  wire(metal, 2.506, 0.359, 0.032, steel)
  disc(metal, 2.52, -0.082, 0.16, black)
  for (let i = 0; i < 32; i++) wire(metal, 0.1 + i * 0.075, 0.002, 0.003, bridge)
  for (let i = 0; i < 12; i++) {
    if ([1, 2, 5, 6, 7, 8, 9].includes(i)) continue
    const t = (i * tau) / 12
    screw(metal, 2.37 * Math.cos(t), 2.37 * Math.sin(t), 0.075, 0.064)
  }
  plate(
    metal,
    [
      [-0.39, 2.34],
      [0.29, 2.54, 1.46, 2.04, 1.94, 1.37],
      [2.12, 1.09, 1.78, 0.78, 1.47, 0.86],
      [0.76, 1.08, 0.61, 0.53, 0.26, 0.67],
      [-0.27, 0.85, 0.19, 1.58, -0.39, 2.34],
    ],
    bridge,
    0.135,
  )
  plate(
    metal,
    [
      [-2.31, 0.14],
      [-2.74, -0.84, -1.37, -2.72, 0.38, -2.365],
      [1.14, -2.24, 1.11, -1.59, 0.66, -1.55],
      [0.16, -1.55, 0.04, -2.27, -1.3, -1.98],
      [-2.1, -1.79, -2.25, -0.68, -2.08, -0.32],
      [-2, -0.12, -2.16, 0.22, -2.31, 0.14],
    ],
    bridge,
  )
  screw(metal, 0.094, 2.11, 0.195)
  screw(metal, 1.67, 1.17, 0.195)
  jewel(metal, 0.39, 0.975, 0.195, 0.079)
  jewel(metal, 0.66, -1.894, 0.13)
  screw(metal, -0.14, -2.16, 0.13)
  for (const [x, y, r] of [
    [-0.12, -1.44, 0.152],
    [0.99, 0.47, 0.117],
    [0.94, 1.83, 0.14],
    [-1.88, -0.06, 0.095],
    [-0.2, 0.695, 0.058],
  ]) {
    disc(metal, r, 0.06, 0.12, bronze, x, y)
    wire(metal, r * 0.88, 0.123, 0.009, bevel, x, y)
    screw(metal, x, y, 0.13, r * 0.55)
  }
  batch(metal)
  chapter(g)
  paint(
    g,
    1.58,
    0.65,
    0.195,
    (c) => {
      c.textAlign = 'center'
      c.fillStyle = '#ffe1a3'
      c.font = '.244px "Instrument Serif"'
      c.fillText('Clockwork', 0, -0.01)
      c.font = '.093px "IBM Plex Mono"'
      c.fillText('C A L.   0 1', 0, 0.151)
    },
    0.87,
    1.445,
    640,
  ).rotation.z = -0.42
  paint(g, 5.1, 5.1, 0.138, (c) => {
    c.fillStyle = '#ded9be'
    c.font = '.09px "IBM Plex Mono"'
    c.textAlign = 'center'
    arcText(c, 'S E V E N T E E N   J E W E L S', -2.284, 0, -0.024)
  })
  const crown = group(g, 3.434, 0, -0.047)
  crown.rotation.y = pi / 2
  disc(crown, 0.215, -0.16, 0.44, steel)
  disc(crown, 0.35, 0.08, 0.28, gold)
  for (let i = 0; i < 36; i++) {
    const a = group(crown)
    a.rotation.z = (i * tau) / 36
    block(a, 0.05, 0.053, 0.283, silver, 0, 0.349, 0.08)
  }
  wire(crown, 0.304, 0.228, 0.027, gold)
  disc(crown, 0.3, 0.228, 0.026, steel)
  batch(crown)
  return crown
}

function wheel(g, r, i, wasm, spokes, material) {
  const face = new T.Shape()
  for (let j = 0; j < wasm.cw_teeth(i) * 5; j++) {
    const x = wasm.cw_tooth(i, j, 0),
      y = wasm.cw_tooth(i, j, 1)
    if (j === 0) face.moveTo(x, y)
    else face.lineTo(x, y)
  }
  face.closePath()
  const bore = new T.Path()
  bore.absarc(0, 0, r - 0.11, 0, tau, true)
  face.holes.push(bore)
  extrude(g, face, 0, 0.061, material, 0.005)
  wire(g, r - 0.101, 0.064, 0.009, bevel)
  wire(g, r - 0.064, 0.062, 0.004, bronze)
  for (let j = 0; j < spokes; j++) {
    const spoke = group(g)
    spoke.rotation.z = (j * tau) / spokes
    block(spoke, r - 0.073, r * 0.113, 0.058, material, (r - 0.073) / 2, 0, 0.032)
  }
  disc(g, 0.136, 0.045, 0.089, material)
  wire(g, 0.125, 0.089, 0.009, bevel)
  jewel(g, 0, 0, 0.086, 0.073)
}
function barrel(g) {
  disc(g, 0.767, 0.01, 0.062, bronze)
  disc(g, 0.695, 0.05, 0.037, gold)
  for (let i = 0; i < 18; i++) wire(g, 0.17 + i * 0.029, 0.071, 0.003, bronze)
  for (let i = 0; i < 6; i++)
    screw(g, 0.63 * Math.cos((tau * i) / 6), 0.63 * Math.sin((tau * i) / 6), 0.078, 0.034)
  wire(g, 0.693, 0.076, 0.013, bevel)
  disc(g, 0.32, 0.073, 0.04, steel)
  wire(g, 0.3, 0.1, 0.018, silver)
  screw(g, 0, 0, 0.11, 0.155)
}
function balance(g) {
  const mechanism = group(g, -1.15, -1.05, 0.137)
  disc(mechanism, 0.9, -0.08, 0.025, dark)
  const spring = new T.Curve()
  spring.getPoint = (t) =>
    new T.Vector3(
      (0.13 + 0.47 * t) * Math.cos(22 * pi * t),
      (0.13 + 0.47 * t) * Math.sin(22 * pi * t),
      0,
    )
  mechanism.add(new T.Mesh(new T.TubeGeometry(spring, 480, 0.009, 4, false), steel))
  const rotor = group(mechanism, 0, 0, 0.064)
  ring(rotor, 0.865, 0.751, 0, 0.075, gold)
  wire(rotor, 0.845, 0.083, 0.012, bevel)
  for (let j = 0; j < 3; j++) {
    const a = group(rotor)
    a.rotation.z = (tau * j) / 3
    block(a, 0.826, 0.082, 0.066, gold, 0.4, 0, 0.035)
  }
  for (let i = 0; i < 12; i++)
    screw(rotor, 0.8 * Math.cos((i * tau) / 12), 0.8 * Math.sin((i * tau) / 12), 0.082, 0.035)
  batch(rotor)
  const cock = group(mechanism, 0, 0, 0.17)
  cock.rotation.z = -2.56
  block(cock, 1.21, 0.273, 0.072, steel, 0.495, 0, 0, 0.035)
  block(cock, 1.17, 0.216, 0.045, bridge, 0.495, 0, 0.044)
  disc(cock, 0.19, 0.015, 0.1, silver)
  jewel(cock, 0, 0, 0.067, 0.117)
  screw(cock, 0.795, 0, 0.068, 0.07)
  batch(cock)
  return rotor
}
function hands(g) {
  const parts = []
  for (let j = 0; j < 3; j++) {
    const h = group(g, 0, 0, j * 0.06)
    const len = [1.49, 2.24, 2.48][j],
      width = [0.111, 0.079, 0.018][j]
    const path = new T.Shape()
    path.moveTo(-width * 0.55, -0.29)
    path.lineTo(-width, 0.38)
    path.lineTo(0, len)
    path.lineTo(width, 0.38)
    path.lineTo(width * 0.55, -0.29)
    path.closePath()
    extrude(h, path, 0, 0.026, j === 2 ? red : gold, 0.009)
    if (j < 2) {
      block(h, width * 0.58, len * 0.52, 0.012, milk, 0, len * 0.43, 0.031)
    } else {
      block(h, 0.033, 0.52, 0.021, red, 0, -0.38, 0.014)
      wire(h, 0.085, 0.029, 0.018, red, 0, -0.65)
    }
    disc(h, 0.13 - j * 0.018, 0.021, 0.047, j === 2 ? red : bevel)
    if (j === 2) disc(h, 0.053, 0.05, 0.035, steel)
    batch(h)
    parts.push(h)
  }
  return parts
}
export function buildWatch(scene, wasm) {
  const watch = group(scene)
  shade(watch, 0.08, -0.23, -0.632, 3.99, 0.99)
  shade(watch, 0, -0.05, -0.625, 3.62, 0.92)
  const crown = housing(watch),
    rotor = balance(watch)
  const slots = [],
    pieces = [],
    shadows = []
  let pointers
  for (let i = 0; i < 5; i++) {
    const x = wasm.cw_x(i),
      y = wasm.cw_y(i),
      r = wasm.cw_radius(i)
    slots.push(new T.Vector3(x, y, i === 4 ? 0.54 : 0.205))
    const part = group(scene)
    pieces.push(part)
    if (i === 4) {
      pointers = hands(part)
      break
    }
    disc(watch, r - 0.048, 0.014, 0.025, bridge, x, y)
    for (let k = 0; k < 6; k++) wire(watch, (r - 0.075) * (0.42 + 0.09 * k), 0.029, 0.005, dark, x, y)
    wire(watch, r - 0.055, 0.043, 0.011, steel, x, y)
    wire(watch, r * 0.58, 0.039, 0.005, bridge, x, y)
    disc(watch, 0.185, 0.054, 0.08, steel, x, y)
    wire(watch, 0.138, 0.101, 0.015, bronze, x, y)
    disc(watch, 0.075, 0.132, 0.136, bevel, x, y)
    shadows.push(shade(watch, x + 0.02, y - 0.037, 0.104, r * 1.24, 0.57))
    wheel(part, r, i, wasm, [6, 5, 6, 4][i], i === 2 ? silver : gold)
    if (i === 0) barrel(part)
    batch(part)
  }
  return { watch, crown, rotor, slots, pieces, shadows, pointers }
}
