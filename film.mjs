import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdir, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'

const proof = process.argv.includes('--proof')
const width = proof ? 420 : 1080,
  height = (width * 4) / 3
const fps = 30
const times = proof
  ? [10.25, 10.76, 11.43, 12.16, 12.65, 13.4, 14.05, 14.63, 15.25, 19.1, 19.7, 21.2]
  : Array.from({ length: 21.8 * fps }, (_, i) => i / fps)
const folder = proof ? 'proof.frames' : 'film.frames'
await mkdir(folder, { recursive: true })
const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false, watch: null } })
await server.listen()
const launch = () =>
  chromium.launch({
    executablePath: process.env.CHROME || undefined,
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  })
let index = 0
async function render(browser) {
  const page = await browser.newPage({ viewport: { width, height } })
  page.on('pageerror', (err) => console.error(err))
  page.on('console', (msg) => {
    if (msg.type() === 'error') console.error(msg.text())
  })
  await page.goto(server.resolvedUrls.local[0] + '?film')
  await page.waitForFunction(() => window.frame !== undefined)
  await page.evaluate(() => document.fonts.ready)
  while (index < times.length) {
    const i = index++
    await page.evaluate((t) => {
      window.frame(t)
    }, times[i])
    const data = await page.screenshot({ type: 'jpeg', quality: 97 })
    await writeFile(join(folder, String(i).padStart(4, '0') + '.jpg'), data)
    if (i % 30 === 0) console.log(i, '/', times.length)
  }
}
const workers = await Promise.all(Array.from({ length: proof ? 1 : 3 }, launch))
try {
  await Promise.all(workers.map(render))
} finally {
  await Promise.all(workers.map((browser) => browser.close()))
  await server.close()
}
const input = ['-loglevel', 'error', '-y', '-framerate', String(fps), '-i', join(folder, '%04d.jpg')]
execFileSync(
  'ffmpeg',
  proof
    ? [...input, '-vf', 'scale=270:360,tile=4x3', '-frames:v', '1', join(folder, 'proof.jpg')]
    : [
        ...input,
        '-i',
        'audio/film.m4a',
        '-vf',
        'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p',
        '-color_primaries',
        'bt709',
        '-colorspace',
        'bt709',
        '-color_trc',
        'bt709',
        '-c:v',
        'libx264',
        '-preset',
        'medium',
        '-crf',
        '15',
        '-c:a',
        'copy',
        '-movflags',
        '+faststart',
        'Clockwork.mp4',
      ],
)
