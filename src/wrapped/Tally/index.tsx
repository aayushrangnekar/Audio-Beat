import React from 'react'
import { motion, useReducedMotion } from 'framer-motion'

import { StorySlide } from '../shared/wrapped/StorySlide'
import { topSong } from '../shared/wrapped/data'
import { yearOf } from '../WrappedSchedule'

type Props = Partial<typeof args> & {
  index?: number
  onNext?: () => void
  onPrev?: () => void
  onClose?: () => void
}

const ease = [0.23, 1, 0.32, 1] as const

export default function Tally(props: Props) {
  const {
    year = yearOf(),
    index = 2,
    onNext,
    onPrev,
    onClose,
  } = props

  const reduce = useReducedMotion()

  const nowPlaying =
    topSong.id && topSong.audio
      ? [topSong.title, topSong.artist]
          .filter(Boolean)
          .join(' · ')
      : null

  return (
    <StorySlide
      index={index}
      year={year}
      bg="#ff6a1f"
      fg="#0d0d0f"
      nowPlaying={nowPlaying}
      onNext={onNext}
      onPrev={onPrev}
      onClose={onClose}
    >
      <div className="flex flex-1 flex-col justify-center">
        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.3,
            ease,
            delay: 0.1,
          }}
          className="font-display text-[52px] font-extrabold leading-[0.95] tracking-tight sm:text-7xl"
        >
          You listened to a lot this year.
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.25,
            ease,
            delay: 0.3,
          }}
          className="mt-4 font-display text-2xl font-bold"
        >
          We kept a tally.
        </motion.p>

        {/* Decorative animated tally marks */}

        <svg
          viewBox="0 0 300 80"
          className="mt-10 w-full max-w-sm"
          aria-hidden
        >
          {Array.from({ length: 3 }, (_, g) =>
            Array.from({ length: 5 }, (_, i) => {
              const n = g * 5 + i
              const x0 = g * 100 + 10

              const line =
                i < 4
                  ? {
                      x1: x0 + i * 16,
                      y1: 10,
                      x2: x0 + i * 16,
                      y2: 70,
                    }
                  : {
                      x1: x0 - 8,
                      y1: 58,
                      x2: x0 + 56,
                      y2: 22,
                    }

              return (
                <motion.line
                  key={n}
                  {...line}
                  stroke="currentColor"
                  strokeWidth={7}
                  strokeLinecap="round"
                  initial={{
                    pathLength: reduce ? 1 : 0,
                  }}
                  animate={{
                    pathLength: 1,
                  }}
                  transition={{
                    duration: reduce ? 0 : 0.14,
                    ease: 'easeOut',
                    delay: reduce
                      ? 0
                      : 0.45 + n * 0.06,
                  }}
                />
              )
            }),
          )}
        </svg>
      </div>
    </StorySlide>
  )
}

export const args = {
  get year() {
    return yearOf()
  },
}

export const argTypes = {
  year: { control: 'number' },
}
