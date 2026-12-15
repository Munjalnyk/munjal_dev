import type { ImgHTMLAttributes } from 'react'
import manifest from '@/data/image-manifest.json'

type Entry = { w: number; h: number; widths: number[] }
const MANIFEST = manifest as Record<string, Entry>

/** Look up intrinsic size of an image in /img (from the optimisation manifest). */
export function imageMeta(src: string): Entry | undefined {
  if (!src.startsWith('/img/')) return undefined
  return MANIFEST[src.slice(5)]
}

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> & {
  src: string
  /** Layout width hint for the browser, e.g. "(min-width: 1024px) 50vw, 100vw" */
  sizes?: string
  priority?: boolean
}

/**
 * Responsive image. When an optimised WebP set exists (see
 * scripts/optimize-images.mjs) it is served via <picture>; otherwise the
 * original file is used as-is, so new photos work before optimising.
 */
export default function Img({ src, sizes = '100vw', priority, alt = '', ...rest }: Props) {
  const meta = imageMeta(src)
  const common = {
    alt,
    decoding: 'async' as const,
    loading: priority ? ('eager' as const) : ('lazy' as const),
    // React 18 passes this attribute through only in lower case
    ...(priority ? { fetchpriority: 'high' } : {}),
    width: meta?.w,
    height: meta?.h,
    ...rest,
  }

  if (!meta || meta.widths.length === 0) return <img src={src} {...common} />

  const base = src.slice(5).replace(/\.[^.]+$/, '')
  const srcSet = meta.widths.map((w) => `/img/opt/${base}-${w}.webp ${w}w`).join(', ')

  return (
    <picture className="contents">
      <source type="image/webp" srcSet={srcSet} sizes={sizes} />
      <img src={src} {...common} />
    </picture>
  )
}
