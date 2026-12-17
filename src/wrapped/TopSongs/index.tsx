import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { Music2 } from 'lucide-react'

import { StorySlide } from '../shared/wrapped/StorySlide'
import { topSongs } from '../shared/wrapped/data'
import { yearOf } from '../WrappedSchedule'

type Props = Partial<typeof args> & {
  index?: number
  onNext?: () => void
  onPrev?: () => void
  onClose?: () => void
}

const ease = [0.23, 1, 0.32, 1] as const

function SongArtwork({
  src,
  large = false,
}: {
  src: string
  large?: boolean
}) {
  const [failedSrc, setFailedSrc] =
    useState<string | null>(null)

  const size = large
    ? 'size-36 rounded-md sm:size-44'
    : 'size-11 rounded'

  return (
    <div
      className={`relative grid shrink-0 place-items-center overflow-hidden bg-ink/10 ${size}`}
    >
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
          className={`text-ink/40 ${
            large ? 'size-12' : 'size-5'
          }`}
        />
      )}
    </div>
  )
}

export default function TopSongs(props: Props) {
  const {
    year = yearOf(),
    index = 6,
    onNext,
    onPrev,
    onClose,
  } = props

  const [first, ...rest] = topSongs.slice(0, 5)

  return (
    <StorySlide
      index={index}
      year={year}
      bg="#f5f1e8"
      fg="#0d0d0f"
      onNext={onNext}
      onPrev={onPrev}
      onClose={onClose}
    >
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-4">

        {first ? (
          <>
            {/* Number one song */}

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.3,
                ease,
                delay: 0.05,
              }}
              className="flex items-end gap-4"
            >
              <SongArtwork
                src={first.song.cover}
                large
              />

              <div className="min-w-0 pb-1">
                <span className="font-display text-5xl font-extrabold leading-none">
                  1
                </span>

                <p className="mt-2 font-display text-2xl font-extrabold leading-tight">
                  {first.song.title}
                </p>

                <p className="truncate text-sm font-medium text-ink/70">
                  {first.song.artist}
                </p>
              </div>
            </motion.div>

            {/* Remaining ranked songs */}

            {rest.length > 0 && (
              <ol className="mt-5 divide-y divide-ink/15 border-t border-ink/15">
                {rest.map(({ song, plays }, i) => (
                  <motion.li
                    key={song.id}
                    initial={{
                      opacity: 0,
                      x: -16,
                    }}
                    animate={{
                      opacity: 1,
                      x: 0,
                    }}
                    transition={{
                      duration: 0.25,
                      ease,
                      delay: 0.25 + i * 0.05,
                    }}
                    className="flex items-center gap-3 py-2.5"
                  >
                    <span className="w-6 font-display text-xl font-extrabold tabular-nums">
                      {i + 2}
                    </span>

                    <SongArtwork
                      src={song.cover}
                    />

                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">
                        {song.title}
                      </p>

                      <p className="truncate text-sm text-ink/65">
                        {song.artist}
                      </p>
                    </div>

                    <span className="shrink-0 text-xs font-medium tabular-nums text-ink/60">
                      {plays} {plays === 1 ? 'play' : 'plays'}
                    </span>
                  </motion.li>
                ))}
              </ol>
            )}

            <motion.h1
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.25,
                ease,
                delay: 0.5,
              }}
              className="mt-6 font-display text-[44px] font-extrabold leading-none tracking-tight"
            >
              {topSongs.length === 1
                ? 'Your top song'
                : 'Your top songs'}
            </motion.h1>
          </>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.25,
              ease,
            }}
            className="text-center"
          >
            <Music2 className="mx-auto size-14 text-ink/40" />

            <h1 className="mt-5 font-display text-[36px] font-extrabold leading-tight">
              Your top songs
            </h1>

            <p className="mt-3 text-sm font-medium text-ink/65">
              No eligible songs were recorded for {year}.
            </p>
          </motion.div>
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
