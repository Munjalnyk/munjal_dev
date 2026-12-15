// Generates responsive WebP versions of every image in assets/img and a manifest
// the site uses to build srcset + width/height (prevents layout shift).
//
//   npm run optimize:images
//
// Run it again after adding or replacing a photo in assets/img, then commit the
// new files in assets/img/opt/ and src/data/image-manifest.json.
import { createRequire } from 'node:module'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const sharp = createRequire(import.meta.url)('sharp')
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SRC = path.join(root, 'assets/img')
const OUT = path.join(SRC, 'opt')
const MANIFEST = path.join(root, 'src/data/image-manifest.json')
const WIDTHS = [480, 960, 1600]
const QUALITY = 72

await fs.mkdir(OUT, { recursive: true })
const files = (await fs.readdir(SRC)).filter((f) => /\.(jpe?g|png)$/i.test(f)).sort()
const manifest = {}
let before = 0
let after = 0

for (const file of files) {
  const input = path.join(SRC, file)
  const stat = await fs.stat(input)
  const meta = await sharp(input).rotate().metadata()
  const w = meta.autoOrient?.width ?? meta.width
  const h = meta.autoOrient?.height ?? meta.height
  const base = file.replace(/\.[^.]+$/, '')
  const widths = [...new Set([...WIDTHS.filter((x) => x < w), Math.min(w, WIDTHS.at(-1))])]

  for (const width of widths) {
    const out = path.join(OUT, `${base}-${width}.webp`)
    const fresh = await fs.stat(out).then((s) => s.mtimeMs >= stat.mtimeMs).catch(() => false)
    if (!fresh) {
      await sharp(input).rotate().resize({ width }).webp({ quality: QUALITY, effort: 5 }).toFile(out)
    }
  }
  const largest = (await fs.stat(path.join(OUT, `${base}-${widths.at(-1)}.webp`))).size
  before += stat.size
  after += largest
  manifest[file] = { w, h, widths }
}

await fs.writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + '\n')
const kb = (n) => `${(n / 1024).toFixed(0)} KB`
console.log(`${files.length} images · originals ${kb(before)} → largest WebP ${kb(after)}`)
