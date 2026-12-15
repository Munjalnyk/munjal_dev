import { AnimatePresence, m } from 'framer-motion'
import { Check } from 'lucide-react'
import { useEffect, useState } from 'react'

const EVENT = 'mn:toast'

/** Show a short confirmation message at the bottom of the screen. */
export function toast(message: string) {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: message }))
}

export default function Toaster() {
  const [msg, setMsg] = useState<{ text: string; id: number } | null>(null)

  useEffect(() => {
    let timer: number | undefined
    const onToast = (e: Event) => {
      const text = (e as CustomEvent<string>).detail
      setMsg({ text, id: Date.now() })
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setMsg(null), 2400)
    }
    window.addEventListener(EVENT, onToast)
    return () => {
      window.removeEventListener(EVENT, onToast)
      window.clearTimeout(timer)
    }
  }, [])

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-[120] flex justify-center px-4" aria-live="polite">
      <AnimatePresence>
        {msg && (
          <m.div
            key={msg.id}
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="chamfer flex items-center gap-3 bg-ink px-4 py-3 font-mono text-label uppercase text-bg shadow-2xl"
          >
            <span className="flex h-4 w-4 items-center justify-center bg-signal text-[#06110d]">
              <Check size={12} strokeWidth={3} />
            </span>
            {msg.text}
          </m.div>
        )}
      </AnimatePresence>
    </div>
  )
}
