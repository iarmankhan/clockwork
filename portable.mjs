// Bundle sounds, wasm and fonts directly for offline file:// playback.
import { build } from 'vite'
import { readFile, writeFile } from 'node:fs/promises'
const result = await build({ base: './', build: { write: false, assetsInlineLimit: Infinity } })
const files = result.output
const html = files.find((f) => f.fileName === 'index.html').source
const js = files.find((f) => f.type === 'chunk').code
const css = files.find((f) => f.fileName.endsWith('.css')).source
const notices = await readFile('public/THIRD-PARTY.txt', 'utf8')
const doc = html
  .replace(
    /<script type="module"[^>]+><\/script>/,
    () => '<script type="module">' + js.replaceAll('</script>', '<\\/script>') + '</script>',
  )
  .replace(/<link rel="stylesheet"[^>]+>/, () => '<style>' + css + '</style>')
  .replace(
    '</body>',
    () =>
      '<template id="licenses">' +
      notices.replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
      '</template></body>',
  )
if (!doc.includes('data:application/wasm') || !doc.includes('data:audio/')) throw Error('Missing media')
await writeFile('Clockwork.html', doc)
