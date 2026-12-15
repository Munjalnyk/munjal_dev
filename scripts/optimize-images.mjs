// Generates responsive WebP versions of every image in assets/img (including
// project subfolders) and a manifest the site uses to build srcset +
// width/height (prevents layout shift).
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

// Photos: up to 1600 px, lossy.
const WIDTHS = [480, 960, 1600]
const QUALITY = 72

// Line art (schematics, drawings, plots, screenshots): the text has to stay
// sharp, so these get a 2400 px top size for zooming and are encoded as either
// high-quality lossy or near-lossless WebP, whichever is smaller.
// Paths are relative to assets/img.
const LINE_ART = [
  /^led-power-box\/(?!.*pcb-3d)/,
  /^solar-flow\/(fig02|fig09|fig10|fig11)/,
  /^cochlear-model\//,
  /^coursework\//,
]
const LINE_ART_WIDTHS = [480, 960, 1600, 2400]

// Used as-is, never shown through <Img>.
const SKIP = new Set(['og.png'])

// Shown through <Img> but served exactly as supplied: only the size goes in the
// manifest (for width/height), no WebP copies are made. The Solar Flow pack
// ships its line art as PNG on purpose and asks for it not to be re-encoded.
const AS_IS = [/^solar-flow\/.*\.png$/i]

const toPosix = (p) => p.split(path.sep).join('/')

const files = (await fs.readdir(SRC, { recursive: true }))
  .map(toPosix)
  .filter((f) => !f.startsWith('opt/') && /\.(jpe?g|png)$/i.test(f) && !SKIP.has(f))
  .sort()

const manifest = {}
let before = 0
let after = 0

async function encode(input, width, lineArt) {
  const resized = () => sharp(input).rotate().resize({ width })
  if (!lineArt) return resized().webp({ quality: QUALITY, effort: 5 }).toBuffer()
  const [lossy, nearLossless] = await Promise.all([
    resized().webp({ quality: 90, effort: 5 }).toBuffer(),
    resized().webp({ nearLossless: true, quality: 60, effort: 5 }).toBuffer(),
  ])
  return lossy.length <= nearLossless.length ? lossy : nearLossless
}

for (const file of files) {
  const input = path.join(SRC, file)
  const stat = await fs.stat(input)
  const meta = await sharp(input).rotate().metadata()
  const w = meta.autoOrient?.width ?? meta.width
  const h = meta.autoOrient?.height ?? meta.height
  if (AS_IS.some((re) => re.test(file))) {
    manifest[file] = { w, h, widths: [] }
    before += stat.size
    after += stat.size
    continue
  }
  const lineArt = LINE_ART.some((re) => re.test(file))
  const steps = lineArt ? LINE_ART_WIDTHS : WIDTHS
  const base = file.replace(/\.[^.]+$/, '')
  const widths = [...new Set([...steps.filter((x) => x < w), Math.min(w, steps.at(-1))])]

  await fs.mkdir(path.dirname(path.join(OUT, base)), { recursive: true })
  for (const width of widths) {
    const out = path.join(OUT, `${base}-${width}.webp`)
    const fresh = await fs.stat(out).then((s) => s.mtimeMs >= stat.mtimeMs).catch(() => false)
    if (!fresh) await fs.writeFile(out, await encode(input, width, lineArt))
  }
  const largest = (await fs.stat(path.join(OUT, `${base}-${widths.at(-1)}.webp`))).size
  before += stat.size
  after += largest
  manifest[file] = { w, h, widths }
}

await fs.writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + '\n')
const kb = (n) => `${(n / 1024).toFixed(0)} KB`
console.log(`${files.length} images · originals ${kb(before)} → largest WebP ${kb(after)}`)
