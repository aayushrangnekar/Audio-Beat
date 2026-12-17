
import {
  useEffect,
  useRef,
  useState,
} from 'react'

import {
  motion,
  useMotionValue,
  useTransform,
  type PanInfo,
} from 'framer-motion'

import {
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'

import { StorySlide } from '../shared/wrapped/StorySlide'

type Props = Partial<typeof args> & {
  index?: number
  onRip?: () => void
  onClose?: () => void
}

const ease = [0.23, 1, 0.32, 1] as const

export default function CardPack(
  props: Props
) {
  const {
    year,
    cardCount,
    index = 9,
    onRip,
    onClose,
  } = {
    ...args,
    ...props,
  }

  const count = Number.isFinite(cardCount)
    ? Math.min(
        5,
        Math.max(
          0,
          Math.round(cardCount)
        )
      )
    : 0

  const [ripped, setRipped] =
    useState<0 | 1 | -1>(0)

  const ripping = useRef(false)

  const ripTimer =
    useRef<ReturnType<typeof setTimeout> | null>(
      null
    )

  const x = useMotionValue(0)

  const rotate = useTransform(
    x,
    [-160, 0, 160],
    [-14, 0, 14]
  )

  const originX = useTransform(
    x,
    value => value >= 0 ? 0 : 1
  )

  useEffect(() => {
    return () => {
      if (ripTimer.current !== null) {
        clearTimeout(ripTimer.current)
      }
    }
  }, [])

  const rip = (dir: 1 | -1) => {
    if (ripping.current) {
      return
    }

    ripping.current = true

    setRipped(dir)

    ripTimer.current = setTimeout(() => {
      ripTimer.current = null

      onRip?.()
    }, 420)
  }

  const handleDragEnd = (
    _: unknown,
    info: PanInfo
  ) => {
    if (
      info.offset.x > 70 ||
      info.velocity.x > 450
    ) {
      rip(1)
    } else if (
      info.offset.x < -70 ||
      info.velocity.x < -450
    ) {
      rip(-1)
    }
  }

  if (count === 0) {
    return (
      <StorySlide
        index={index}
        year={year}
        bg="#2b1260"
        fg="#f5f1e8"
        swipe={false}
        hint={null}
        onClose={onClose}
      >
        <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
          <h2 className="font-display text-4xl font-extrabold">
            Every listen counts.
          </h2>

          <p className="max-w-xs text-paper/80">
            Artist cards aren’t available because
            your listening history does not contain
            recognized artist names.
          </p>

          <button
            type="button"
            onClick={onRip}
            className="rounded-full bg-pink px-6 py-3 font-bold text-ink"
          >
            Continue
          </button>
        </div>
      </StorySlide>
    )
  }

  return (
    <StorySlide
      index={index}
      year={year}
      bg="#2b1260"
      fg="#f5f1e8"
      swipe={false}
      hint={null}
      onClose={onClose}
    >
      <div className="flex flex-1 flex-col items-center justify-center gap-8">
        <motion.div
          initial={{
            opacity: 0,
            scale: 0.96,
            y: 30,
          }}
          animate={{
            opacity: 1,
            scale: 1,
            y: 0,
          }}
          transition={{
            duration: 0.3,
            ease,
          }}
        >
          <div>
            <div className="relative h-[360px] w-[236px]">
              {/* Tear-off strip */}

              <motion.div
                drag={ripped ? false : 'x'}
                dragConstraints={{
                  left: 0,
                  right: 0,
                }}
                dragElastic={0.55}
                onDragEnd={handleDragEnd}
                style={{
                  x,
                  rotate,
                  originX,
                }}
                className="absolute inset-x-0 top-0 z-10 h-[52px] cursor-grab touch-none active:cursor-grabbing"
                animate={
                  ripped
                    ? {
                        x: ripped * 240,
                        y: -140,
                        rotate: ripped * 38,
                        opacity: 0,
                      }
                    : {
                        y: 0,
                        opacity: 1,
                      }
                }
                transition={{
                  duration: 0.3,
                  ease,
                }}
              >
                <Crimp edge="top" />

                <div className="flex h-[40px] items-center justify-center gap-1.5 bg-pink text-[10px] font-bold text-ink/60">
                  <ChevronLeft className="size-3" />

                  Tear here

                  <ChevronRight className="size-3" />
                </div>
              </motion.div>

              {/* Pack body */}

              <motion.div
                className="absolute inset-x-0 bottom-0 top-[52px] flex flex-col"
                animate={
                  ripped
                    ? {
                        y: 60,
                        scale: 0.96,
                        opacity: 0,
                      }
                    : {
                        y: 0,
                        scale: 1,
                        opacity: 1,
                      }
                }
                transition={{
                  duration: 0.3,
                  ease,
                  delay: ripped ? 0.1 : 0,
                }}
              >
                <div className="relative flex flex-1 flex-col overflow-hidden border-t-2 border-dashed border-ink/40 bg-pink px-5 pb-4 pt-5 text-ink">
                  <span
                    aria-hidden
                    className="absolute -left-10 top-0 h-full w-14 -skew-x-12 bg-paper/20"
                  />

                  <span className="relative font-display text-sm font-bold">
                    {year}
                  </span>

                  <span className="relative mt-1 font-display text-[54px] font-extrabold leading-[0.85] tracking-tight">
                    Top
                    <br />
                    {count === 1 ? 'Artist' : 'Artists'}
                  </span>

                  <span className="relative mt-auto flex items-end justify-between">
                    <span className="text-xs font-semibold leading-tight">
                      {count}{' '}
                      {count === 1 ? 'card' : 'cards'}

                      <br />

                      Sealed for {year}
                    </span>

                    <span className="font-display text-[88px] font-extrabold leading-[0.75]">
                      {count}
                    </span>
                  </span>
                </div>

                <Crimp edge="bottom" />
              </motion.div>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{
            opacity: ripped ? 0 : 1,
          }}
          transition={{
            duration: 0.2,
            delay: ripped ? 0 : 0.3,
          }}
          className="flex items-center gap-3 font-display text-xl font-bold"
        >
          <motion.span
            animate={{
              x: [0, -5, 0],
            }}
            transition={{
              duration: 1.2,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          >
            <ChevronLeft className="size-5" />
          </motion.span>

          <button
            type="button"
            disabled={!!ripped}
            onClick={() => rip(1)}
          >
            Swipe to rip open
          </button>

          <motion.span
            animate={{
              x: [0, 5, 0],
            }}
            transition={{
              duration: 1.2,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          >
            <ChevronRight className="size-5" />
          </motion.span>
        </motion.div>
      </div>
    </StorySlide>
  )
}

export const args = {
  year: new Date().getFullYear(),
  cardCount: 0,
}

export const argTypes = {
  year: { control: 'number' },
  cardCount: { control: 'number' },
}

function Crimp({
  edge,
}: {
  edge: 'top' | 'bottom'
}) {
  return (
    <svg
      viewBox="0 0 236 12"
      preserveAspectRatio="none"
      className="block h-3 w-full text-pink"
      aria-hidden
    >
      <path
        fill="currentColor"
        d={
          edge === 'top'
            ? `M0 12 ${Array.from(
                { length: 20 },
                (_, i) =>
                  `L${i * 11.8 + 5.9} 0 L${(i + 1) * 11.8} 12`
              ).join(' ')} Z`
            : `M0 0 ${Array.from(
                { length: 20 },
                (_, i) =>
                  `L${i * 11.8 + 5.9} 12 L${(i + 1) * 11.8} 0`
              ).join(' ')} Z`
        }
      />
    </svg>
  )
}
