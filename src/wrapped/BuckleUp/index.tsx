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

export default function BuckleUp(props: Props) {
  const {
    username = '',
    year = yearOf(),
    index = 0,
    onNext,
    onPrev,
    onClose,
  } = props

  return (
    <StorySlide
      index={index}
      year={year}
      bg="#2b1260"
      fg="#f5f1e8"
      onNext={onNext}
      onPrev={onPrev}
      onClose={onClose}
    >
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <motion.p
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.3,
            ease,
            delay: 0.1,
          }}
          className="font-display text-4xl font-bold sm:text-5xl"
        >
          Buckle up,
        </motion.p>

        <motion.p
          initial={{
            opacity: 0,
            y: 24,
            scale: 0.96,
          }}
          animate={{
            opacity: 1,
            y: 0,
            scale: 1,
          }}
          transition={{
            duration: 0.3,
            ease,
            delay: 0.22,
          }}
          className="mt-1 max-w-full break-words font-display text-[64px] font-extrabold leading-none tracking-tight text-lime sm:text-[88px]"
        >
          {username.trim() || 'Music lover'}
        </motion.p>
      </div>
    </StorySlide>
  )
}

export const args = {
  username: '',
  get year() {
    return yearOf()
  },
}

export const argTypes = {
  username: { control: 'text' },
  year: { control: 'number' },
}
