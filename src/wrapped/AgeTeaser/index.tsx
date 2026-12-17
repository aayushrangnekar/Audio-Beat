import React from 'react'
import { motion } from 'framer-motion'

import { StorySlide } from '../shared/wrapped/StorySlide'
import { yearOf } from '../WrappedSchedule'

type Props = Partial<typeof args> & {
  index?: number
  onNext?: () => void
  onPrev?: () => void
  onClose?: () => void
}

const ease = [0.23, 1, 0.32, 1] as const

export default function AgeTeaser(props: Props) {
  const {
    year = yearOf(),
    index = 4,
    onNext,
    onPrev,
    onClose,
  } = props

  return (
    <StorySlide
      index={index}
      year={year}
      bg="#ffc93c"
      fg="#0d0d0f"
      onNext={onNext}
      onPrev={onPrev}
      onClose={onClose}
    >
      <div className="relative flex flex-1 flex-col justify-center">
        <motion.span
          aria-hidden
          initial={{
            opacity: 0,
            scale: 0.96,
            rotate: -8,
          }}
          animate={{
            opacity: 1,
            scale: 1,
            rotate: 8,
          }}
          transition={{
            duration: 0.3,
            ease,
            delay: 0.25,
          }}
          className="pointer-events-none absolute -right-4 top-2 font-display text-[260px] font-extrabold leading-none text-ink/10"
        >
          ?
        </motion.span>

        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.3,
            ease,
            delay: 0.1,
          }}
          className="relative font-display text-[56px] font-extrabold leading-[0.95] tracking-tight sm:text-7xl"
        >
          New year, new listening age?
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.25,
            ease,
            delay: 0.3,
          }}
          className="relative mt-5 font-display text-2xl font-bold"
        >
          Let’s find out.
        </motion.p>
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
