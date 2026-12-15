import { createContext, useContext } from 'react'
import type { LightboxItem } from '@/components/Lightbox'

export type TocItem = { id: string; label: string }

/** A figure on a project page. Every image on the page is listed once, in reading order. */
export type CaseImage = LightboxItem & { alt: string }

type CaseCtx = {
  toc: TocItem[]
  images: CaseImage[]
  /** Open an image (by src) in the lightbox */
  openImage: (src: string) => void
}

export const CaseContext = createContext<CaseCtx>({ toc: [], images: [], openImage: () => {} })
export const useCase = () => useContext(CaseContext)

/** Section number ("05") from its position in the table of contents. */
export function useSectionNumber(id: string) {
  const { toc } = useCase()
  const i = toc.findIndex((t) => t.id === id)
  return i < 0 ? '' : String(i + 1).padStart(2, '0')
}

/** Figure number and details for an image on the page. */
export function useFigure(src: string) {
  const { images, openImage } = useCase()
  const i = images.findIndex((x) => x.src === src)
  if (i < 0 && import.meta.env.DEV) console.warn(`[case] image not in the page list: ${src}`)
  return { n: i + 1, image: images[i], open: () => openImage(src) }
}
