import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import test from 'node:test'

const bytes = await readFile(new URL('./engine/movement.wasm', import.meta.url))
const { instance } = await WebAssembly.instantiate(bytes)
const m = instance.exports
m.__wasm_call_ctors?.()

test('browser can assemble once, charge in three strokes and read the running watch', () => {
  let step = 0
  for (let i = 0; i < 5; i++) {
    const pivot = [m.cw_x(i), m.cw_y(i)]
    assert.equal(m.cw_place(step, i, pivot[0] + 1, pivot[1]), step)
    step = m.cw_place(step, i, ...pivot)
    assert.equal(step, i + 1)
    assert.equal(m.cw_place(step, i, ...pivot), step)
  }
  let charge = 0
  for (let i = 0; i < 3; i++) charge = m.cw_wind(step, charge, 1)
  assert.equal(charge, 1)
  assert.equal(m.cw_angle(7, 0.24), m.cw_angle(7, 0.1))
  assert.ok(m.cw_angle(7, 0.35) < m.cw_angle(7, 0.24))
  assert.ok(Math.abs(m.cw_time(1, 900) + Math.PI / 2) < 1e-10)
})

test('camera tracks are finite and each part seats on its sound cue', () => {
  for (let i = 0; i < 5; i++) {
    const cue = 3.2 + i * 1.9
    assert.ok(m.cw_movie(i, cue - 0.05) < 1)
    assert.equal(m.cw_movie(i, cue + 0.0001), 1)
  }
  for (let f = 0; f < 540; f++) {
    for (let i = 0; i < 8; i++) assert.ok(Number.isFinite(m.cw_camera(i, f / 30)))
    assert.ok(m.cw_camera(2, f / 30) > 0)
  }
})
