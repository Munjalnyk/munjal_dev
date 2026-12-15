import { AnimatePresence, LazyMotion, domAnimation } from 'framer-motion'
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import About from '@/components/About'
import Contact from '@/components/Contact'
import Credentials from '@/components/Credentials'
import Experience from '@/components/Experience'
import Footer from '@/components/Footer'
import Gallery from '@/components/Gallery'
import Hero from '@/components/Hero'
import Navbar from '@/components/Navbar'
import Projects from '@/components/Projects'
import Skills from '@/components/Skills'
import Testimonials from '@/components/Testimonials'
import TraceSpine from '@/components/TraceSpine'
import Toaster from '@/components/ui/Toast'
import { projects } from '@/data'
import { useHash } from '@/lib/hooks'
import { PALETTE_EVENT, closeProject } from '@/lib/site'

const ProjectModal = lazy(() => import('@/components/ProjectModal'))
const CommandPalette = lazy(() => import('@/components/CommandPalette'))

const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))

export default function App() {
  /* ── project case studies live at #/projects/<slug> ── */
  const hash = useHash()
  const slug = hash.startsWith('#/projects/') ? decodeURIComponent(hash.slice('#/projects/'.length)) : null
  const activeSlug = slug && projects.some((p) => p.slug === slug) ? slug : null
  const landedOnProject = useRef(Boolean(activeSlug))

  const closeModal = useCallback(() => {
    if (!landedOnProject.current && window.history.length > 1) window.history.back()
    else closeProject()
    landedOnProject.current = false
  }, [])

  /* ── arriving from a project page at /#section: scroll there once the page has rendered ── */
  useEffect(() => {
    const id = window.location.hash.slice(1)
    if (!id || id.startsWith('/')) return
    const raf = requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }))
    return () => cancelAnimationFrame(raf)
  }, [])

  /* ── quick navigation (⌘K / Ctrl K / "/") ── */
  const [paletteOpen, setPaletteOpen] = useState(false)
  const closePalette = useCallback(() => setPaletteOpen(false), [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((o) => !o)
      } else if (e.key === '/' && !isTyping(e.target)) {
        e.preventDefault()
        setPaletteOpen(true)
      }
    }
    const onOpen = () => setPaletteOpen(true)
    window.addEventListener('keydown', onKey)
    window.addEventListener(PALETTE_EVENT, onOpen)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener(PALETTE_EVENT, onOpen)
    }
  }, [])

  return (
    <LazyMotion features={domAnimation} strict>
      <TraceSpine />
      <Navbar />
      <main id="main">
        <Hero />
        <About />
        <Projects />
        <Experience />
        <Skills />
        <Credentials />
        <Testimonials />
        <Gallery />
        <Contact />
      </main>
      <Footer />

      <AnimatePresence>
        {activeSlug && (
          <Suspense key="project" fallback={null}>
            <ProjectModal slug={activeSlug} onClose={closeModal} />
          </Suspense>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {paletteOpen && (
          <Suspense key="palette" fallback={null}>
            <CommandPalette onClose={closePalette} />
          </Suspense>
        )}
      </AnimatePresence>
      <Toaster />
    </LazyMotion>
  )
}
