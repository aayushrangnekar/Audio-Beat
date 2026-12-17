
import { useState } from 'react'
import { motion } from 'framer-motion'
import { Music2 } from 'lucide-react'

import { StorySlide } from '../shared/wrapped/StorySlide'
import { firstPlay } from '../shared/wrapped/data'

type Props = Partial<typeof args> & {
  index?: number
  onNext?: () => void
  onPrev?: () => void
  onClose?: () => void
}

const ease = [0.23, 1, 0.32, 1] as const

export default function FirstSong(
  props: Props
) {
  const {
    year,
    playedAt,
    index = 1,
    onNext,
    onPrev,
    onClose,
  } = {
    ...args,
    ...props,
  }

  const song = firstPlay.song

  const [imageFailed, setImageFailed] =
    useState(false)

  const when = new Date(
    playedAt || firstPlay.playedAt
  )

  const validDate = Number.isFinite(
    when.getTime()
  )

  const dateLabel = validDate
    ? when.toLocaleDateString(
        'en-US',
        {
          month: 'long',
          day: 'numeric',
          timeZone: 'Asia/Kolkata',
        }
      )
    : ''

  const timeLabel = validDate
    ? when.toLocaleTimeString(
        'en-US',
        {
          hour: 'numeric',
          minute: '2-digit',
          hour12: true,
          timeZone: 'Asia/Kolkata',
        }
      )
    : ''

  return (
    <StorySlide
      index={index}
      year={year}
      bg="#2340ff"
      fg="#f5f1e8"
      onNext={onNext}
      onPrev={onPrev}
      onClose={onClose}
    >
      <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
        <motion.p
          initial={{
            opacity: 0,
            y: 16,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{
            duration: 0.25,
            ease,
            delay: 0.05,
          }}
          className="font-display text-2xl font-bold leading-tight"
        >
          The first song you played in {year}
        </motion.p>

        <motion.div
          initial={{
            opacity: 0,
            scale: 0.96,
            rotate: -6,
          }}
          animate={{
            opacity: 1,
            scale: 1,
            rotate: -2,
          }}
          transition={{
            duration: 0.3,
            ease,
            delay: 0.15,
          }}
          className="aspect-square w-[min(68vw,300px)] overflow-hidden rounded-md shadow-[0_24px_60px_rgba(0,0,0,0.35)]"
        >
          {song.cover && !imageFailed ? (
            <img
              src={song.cover}
              alt={`${song.album || song.title} cover`}
              className="size-full object-cover"
              draggable={false}
              onError={() =>
                setImageFailed(true)
              }
            />
          ) : (
            <div className="flex size-full items-center justify-center bg-ink/25">
              <Music2
                size={100}
                strokeWidth={1.5}
                className="text-paper/80"
              />
            </div>
          )}
        </motion.div>

        <motion.div
          initial={{
            opacity: 0,
            y: 16,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{
            duration: 0.25,
            ease,
            delay: 0.3,
          }}
          className="flex flex-col items-center"
        >
          <h1 className="font-display text-4xl font-extrabold leading-none tracking-tight">
            {song.title}
          </h1>

          <p className="mt-2 text-base font-medium opacity-85">
            {song.artist || 'Unknown artist'}
          </p>

          {validDate && (
            <p className="mt-5 rounded-full bg-lime px-4 py-2 text-sm font-semibold text-ink">
              {dateLabel} at {timeLabel}
            </p>
          )}
        </motion.div>
      </div>
    </StorySlide>
  )
}

export const args = {
  year: new Date().getFullYear(),
  playedAt: '',
}

export const argTypes = {
  year: { control: 'number' },
  playedAt: { control: 'text' },
}
