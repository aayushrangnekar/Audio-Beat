import React from 'react'
import { motion, type PanInfo } from 'framer-motion'
import { ChevronUp, X } from 'lucide-react'

type Props = {
  index: number
  total?: number
  year: number
  bg: string
  fg: string
  nowPlaying?: string | null
  /** Text under the chevron; null hides the swipe-up hint. */
  hint?: string | null
  /** Vertical swipe; off where the slide handles its own sideways swipe. */
  swipe?: boolean
  onNext?: () => void
  onPrev?: () => void
  onClose?: () => void
  children: React.ReactNode
}

export function StorySlide({
  index,
  total = 11,
  year,
  bg,
  fg,
  nowPlaying,
  hint = 'Swipe up',
  swipe = true,
  onNext,
  onPrev,
  onClose,
  children,
}: Props) {
  const handleDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y < -60 || info.velocity.y < -500) onNext?.()
    else if (info.offset.y > 60 || info.velocity.y > 500) onPrev?.()
  }

  return (
    <motion.section
      className="relative flex h-screen w-full touch-none select-none flex-col overflow-hidden"
      style={{ backgroundColor: bg, color: fg }}
      drag={swipe ? 'y' : false}
      dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={0.22}
      onDragEnd={handleDragEnd}
    >
      <header className="relative z-20 px-4 pt-3">
        <div className="flex gap-1" aria-label={`Slide ${index + 1} of ${total}`}>
          {Array.from({ length: total }, (_, i) => (
            <span
              key={i}
              className="h-[3px] flex-1 rounded-full bg-current"
              style={{ opacity: i <= index ? 1 : 0.25 }}
            />
          ))}
        </div>
        <div className="mt-3 flex items-center justify-between gap-3">
          <span className="font-display text-[15px] font-bold tracking-tight">{year} Wrapped</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Wrapped"
            className="-mr-2 grid size-9 place-items-center rounded-full transition-opacity duration-150 hover:opacity-70"
          >
            <X className="size-5" />
          </button>
        </div>
        {nowPlaying && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            className="mt-1 flex min-w-0 items-center gap-2 text-xs font-medium"
          >
            <Equalizer />
            <span className="truncate opacity-80">{nowPlaying}</span>
          </motion.div>
        )}
      </header>

      <div className="relative z-10 flex min-h-0 flex-1 flex-col px-6">{children}</div>

      {hint && (
        <button
          type="button"
          onClick={onNext}
          className="relative z-10 mx-auto flex flex-col items-center gap-0.5 pb-6 pt-2 text-xs font-semibold opacity-80"
        >
          <motion.span
            animate={{ y: [0, -5, 0] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
          >
            <ChevronUp className="size-5" />
          </motion.span>
          {hint}
        </button>
      )}
    </motion.section>
  )
}

function Equalizer() {
  return (
    <span className="flex h-3 items-end gap-[2px]" aria-hidden>
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="w-[3px] origin-bottom rounded-sm bg-current"
          style={{ height: 12 }}
          animate={{ scaleY: [0.3, 1, 0.5, 0.9, 0.3] }}
          transition={{ duration: 1.1, repeat: Infinity, delay: i * 0.18, ease: 'linear' }}
        />
      ))}
    </span>
  )
}
