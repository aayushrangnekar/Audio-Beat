import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { Music2 } from 'lucide-react'

import { StorySlide } from '../shared/wrapped/StorySlide'
import { monthlyTop } from '../shared/wrapped/data'
import { yearOf } from '../WrappedSchedule'

type Props = Partial<typeof args> & {
  index?: number
  onNext?: () => void
  onPrev?: () => void
  onClose?: () => void
}

const ease = [0.23, 1, 0.32, 1] as const

const RECORDING_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
]

function MonthlyArtwork({
  src,
}: {
  src: string
}) {
  const [failedSrc, setFailedSrc] =
    useState<string | null>(null)

  return (
    <div className="grid size-9 shrink-0 place-items-center overflow-hidden rounded bg-ink/10">
      {src && failedSrc !== src ? (
        <img
          src={src}
          alt=""
          decoding="async"
          onError={() => setFailedSrc(src)}
          className="h-full w-full object-cover"
        />
      ) : (
        <Music2
          aria-hidden
          className="size-4 text-ink/40"
        />
      )}
    </div>
  )
}

export default function MonthlyTop(props: Props) {
  const {
    year = yearOf(),
    index = 7,
    onNext,
    onPrev,
    onClose,
  } = props

  // Only January through November can
  // contribute to annual Wrapped.

  const months = monthlyTop
    .filter(({ month }) =>
      RECORDING_MONTHS.includes(month)
    )
    .sort(
      (a, b) =>
        RECORDING_MONTHS.indexOf(a.month) -
        RECORDING_MONTHS.indexOf(b.month)
    )

  return (
    <StorySlide
      index={index}
      year={year}
      bg="#7ff0c8"
      fg="#0d0d0f"
      onNext={onNext}
      onPrev={onPrev}
      onClose={onClose}
    >
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center py-2">
        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.25,
            ease,
          }}
          className="font-display text-[34px] font-extrabold leading-[0.95] tracking-tight"
        >
          The song that ran each month
        </motion.h1>

        {months.length > 0 ? (
          <ul className="mt-4 grid grid-cols-1 gap-x-6 sm:grid-cols-2">
            {months.map(({ month, song }, i) => (
              <motion.li
                key={month}
                initial={{
                  opacity: 0,
                  y: 10,
                }}
                animate={{
                  opacity: 1,
                  y: 0,
                }}
                transition={{
                  duration: 0.22,
                  ease,
                  delay: 0.12 + i * 0.035,
                }}
                className="flex items-center gap-3 border-b border-ink/15 py-1.5"
              >
                <span className="w-[4.5rem] shrink-0 text-xs font-bold">
                  {month}
                </span>

                <MonthlyArtwork
                  src={song.cover}
                />

                <div className="min-w-0 flex-1 leading-tight">
                  <p className="truncate text-sm font-semibold">
                    {song.title}
                  </p>

                  <p className="truncate text-xs text-ink/65">
                    {song.artist}
                  </p>
                </div>
              </motion.li>
            ))}
          </ul>
        ) : (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{
              duration: 0.25,
              delay: 0.15,
            }}
            className="mt-5 text-sm font-medium text-ink/65"
          >
            No monthly listening history was recorded for {year}.
          </motion.p>
        )}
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
