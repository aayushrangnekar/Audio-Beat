
import {
  useMemo,
  useRef,
  useState,
} from 'react'

import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type PanInfo,
} from 'framer-motion'

import {
  ChevronLeft,
  ChevronRight,
  RotateCcw,
} from 'lucide-react'

import { StorySlide } from '../shared/wrapped/StorySlide'

import {
  artistByRank,
  type Artist,
} from '../shared/wrapped/data'

type Props = Partial<typeof args> & {
  index?: number
  onNext?: () => void
  onReplay?: () => void
  onDone?: () => void
  onClose?: () => void
}

const ease = [0.23, 1, 0.32, 1] as const

export default function TopArtistCard(
  props: Props
) {
  const {
    year,
    rank,
    cardCount,
    index = 10,
    onNext,
    onReplay,
    onDone,
    onClose,
  } = {
    ...args,
    ...props,
  }

  const artist = artistByRank(rank)

  const isTop = artist?.rank === 1

  const [dir, setDir] =
    useState<1 | -1>(1)

  const lastFlungRank =
    useRef<number | null>(null)

  const fling = (d: 1 | -1) => {
    if (
      !artist ||
      isTop ||
      lastFlungRank.current === artist.rank
    ) {
      return
    }

    lastFlungRank.current = artist.rank

    setDir(d)

    onNext?.()
  }

  // Handle listening history that
  // has no recognized artist names.

  if (!artist || cardCount === 0) {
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
          <h2 className="font-display text-4xl font-extrabold text-gold">
            What a year.
          </h2>

          <p className="max-w-xs text-paper/80">
            Thanks for making Audio Beat part
            of your soundtrack.
          </p>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={onReplay}
              className="inline-flex h-11 items-center gap-2 rounded-full border border-paper/30 px-5 text-sm font-semibold"
            >
              <RotateCcw className="size-4" />

              Replay
            </button>

            <button
              type="button"
              onClick={onDone}
              className="inline-flex h-11 items-center rounded-full bg-gold px-6 text-sm font-semibold text-ink"
            >
              Done
            </button>
          </div>
        </div>
      </StorySlide>
    )
  }

  return (
    <StorySlide
      index={index}
      year={year}
      bg={isTop ? '#2b1260' : '#0d0d0f'}
      fg="#f5f1e8"
      swipe={false}
      hint={null}
      nowPlaying={
        `${artist.topSong} · ${artist.name}`
      }
      onClose={onClose}
    >
      <div className="relative flex flex-1 flex-col items-center justify-center gap-5 py-2">
        <div className="flex h-8 items-center">
          <AnimatePresence mode="wait">
            <motion.p
              key={artist.rank}
              initial={{
                opacity: 0,
                y: 8,
              }}
              animate={{
                opacity: 1,
                y: 0,
              }}
              exit={{
                opacity: 0,
                y: -8,
              }}
              transition={{
                duration: 0.2,
                ease,
              }}
              className={`font-display font-bold ${
                isTop
                  ? 'text-2xl text-gold'
                  : 'text-lg text-paper/80'
              }`}
            >
              {isTop
                ? 'Your #1 artist of the year'
                : `Your #${artist.rank} artist`}
            </motion.p>
          </AnimatePresence>
        </div>

        <div
          className="relative h-[440px] w-[288px]"
          style={{
            perspective: 1200,
          }}
        >
          {isTop && <Confetti />}

          <AnimatePresence
            custom={dir}
            initial={false}
          >
            <ArtistCard
              key={artist.rank}
              artist={artist}
              onFling={fling}
            />
          </AnimatePresence>
        </div>

        <Pips
          rank={artist.rank}
          cardCount={cardCount}
        />

        <div className="flex h-12 items-center">
          {isTop ? (
            <motion.div
              initial={{
                opacity: 0,
                y: 10,
              }}
              animate={{
                opacity: 1,
                y: 0,
              }}
              transition={{
                duration: 0.25,
                ease,
                delay: 0.6,
              }}
              className="flex gap-3"
            >
              <button
                type="button"
                onClick={onReplay}
                className="inline-flex h-11 items-center gap-2 rounded-full border border-paper/30 px-5 text-sm font-semibold transition-colors duration-150 hover:bg-paper/10"
              >
                <RotateCcw className="size-4" />

                Replay
              </button>

              <button
                type="button"
                onClick={onDone}
                className="inline-flex h-11 items-center rounded-full bg-gold px-6 text-sm font-semibold text-ink transition-opacity duration-150 hover:opacity-90"
              >
                Done
              </button>
            </motion.div>
          ) : (
            <div className="flex items-center gap-3 font-display text-lg font-bold">
              <button
                type="button"
                aria-label="Reveal next artist card to the left"
                onClick={() => fling(-1)}
                className="grid size-9 place-items-center"
              >
                <ChevronLeft className="size-5" />
              </button>

              <span>
                Swipe for #{artist.rank - 1}
              </span>

              <button
                type="button"
                aria-label="Reveal next artist card to the right"
                onClick={() => fling(1)}
                className="grid size-9 place-items-center"
              >
                <ChevronRight className="size-5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </StorySlide>
  )
}

export const args = {
  year: new Date().getFullYear(),
  rank: 1,
  cardCount: 0,
}

export const argTypes = {
  year: {
    control: 'number',
  },

  rank: {
    control: 'select',
    options: [5, 4, 3, 2, 1],
  },

  cardCount: {
    control: 'number',
  },
}

const cardVariants = {
  enter: {
    opacity: 0,
    scale: 0.96,
    y: 40,
    rotateY: -70,
  },

  center: {
    opacity: 1,
    scale: 1,
    y: 0,
    rotateY: 0,
    x: 0,
    rotate: 0,
  },

  exit: (d: number) => ({
    opacity: 0,

    x: d * 420,

    rotate: d * 22,

    transition: {
      duration: 0.28,
      ease,
    },
  }),
}

function ArtistCard({
  artist,
  onFling,
}: {
  artist: Artist
  onFling: (d: 1 | -1) => void
}) {
  const isTop = artist.rank === 1

  const x = useMotionValue(0)

  const tilt = useTransform(
    x,
    [-160, 160],
    [-12, 12]
  )

  const [imageFailed, setImageFailed] =
    useState(false)

  const handleDragEnd = (
    _: unknown,
    info: PanInfo
  ) => {
    if (
      info.offset.x > 80 ||
      info.velocity.x > 450
    ) {
      onFling(1)
    } else if (
      info.offset.x < -80 ||
      info.velocity.x < -450
    ) {
      onFling(-1)
    }
  }

  return (
    <motion.article
      variants={cardVariants}
      initial="enter"
      animate="center"
      exit="exit"
      transition={{
        duration: 0.3,
        ease,
      }}
      drag={isTop ? false : 'x'}
      dragConstraints={{
        left: 0,
        right: 0,
      }}
      dragElastic={0.7}
      onDragEnd={handleDragEnd}
      style={{
        x,
        rotate: tilt,
        backgroundColor: artist.color,
        color: artist.ink,
      }}
      className={`absolute inset-0 flex touch-none flex-col overflow-hidden rounded-2xl p-3 shadow-[0_30px_70px_rgba(0,0,0,0.45)] ${
        isTop
          ? ''
          : 'cursor-grab active:cursor-grabbing'
      }`}
    >
      <div className="flex items-baseline justify-between px-1 pb-2">
        <span className="font-display text-4xl font-extrabold leading-none">
          #{artist.rank}
        </span>

        <span className="text-[11px] font-bold">
          Top artist
        </span>
      </div>

      <div className="relative min-h-0 flex-1 overflow-hidden rounded-lg">
        {artist.photo && !imageFailed ? (
          <img
            src={artist.photo}
            alt={artist.name}
            draggable={false}
            onError={() => setImageFailed(true)}
            className="size-full object-cover"
          />
        ) : (
          <div className="flex size-full items-center justify-center bg-black/20 font-display text-8xl font-extrabold">
            {artist.name
              .slice(0, 1)
              .toUpperCase()}
          </div>
        )}

        {isTop && <Shine />}
      </div>

      <div className="px-1 pt-3">
        <h2 className="font-display text-[28px] font-extrabold leading-none tracking-tight">
          {artist.name}
        </h2>

        <p className="mt-1.5 text-xs font-semibold opacity-80">
          {artist.minutes.toLocaleString('en-US')}{' '}
          min · Top song: {artist.topSong}
        </p>
      </div>
    </motion.article>
  )
}

/** Foil sheen across the #1 artist card. */

function Shine() {
  const reduce = useReducedMotion()

  if (reduce) {
    return null
  }

  return (
    <motion.span
      aria-hidden
      className="pointer-events-none absolute inset-y-0 w-16 -skew-x-12 bg-white/35"
      initial={{
        left: '-30%',
      }}
      animate={{
        left: '130%',
      }}
      transition={{
        duration: 0.9,
        delay: 0.35,
        repeat: Infinity,
        repeatDelay: 2.2,
        ease: [0.45, 0, 0.55, 1],
      }}
    />
  )
}

/** Confetti burst for the #1 artist. */

function Confetti() {
  const reduce = useReducedMotion()

  const pieces = useMemo(
    () =>
      Array.from(
        { length: 44 },
        (_, i) => ({
          id: i,

          x:
            (Math.random() - 0.5) * 520,

          y:
            180 + Math.random() * 420,

          rotate:
            (Math.random() - 0.5) * 720,

          w:
            6 + Math.random() * 6,

          h:
            10 + Math.random() * 8,

          delay:
            Math.random() * 0.12,

          color: [
            '#c8f43a',
            '#ff4fa3',
            '#ffc93c',
            '#7ff0c8',
            '#2340ff',
            '#f5f1e8',
          ][i % 6],
        })
      ),

    []
  )

  if (reduce) {
    return null
  }

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute left-1/2 top-1/4 z-20"
    >
      {pieces.map(p => (
        <motion.span
          key={p.id}
          className="absolute rounded-[2px]"
          style={{
            width: p.w,
            height: p.h,
            backgroundColor: p.color,
          }}
          initial={{
            x: 0,
            y: 0,
            opacity: 1,
            rotate: 0,
            scale: 0.96,
          }}
          animate={{
            x: p.x,

            y: [
              0,
              -140 - Math.abs(p.x) * 0.2,
              p.y,
            ],

            opacity: [1, 1, 0],

            rotate: p.rotate,

            scale: 1,
          }}
          transition={{
            duration: 1.8,

            delay: 0.25 + p.delay,

            ease: [0.22, 1, 0.36, 1],
          }}
        />
      ))}
    </div>
  )
}

/** Dynamic indicators for revealed cards. */

function Pips({
  rank,
  cardCount,
}: {
  rank: number
  cardCount: number
}) {
  const ranks = Array.from(
    { length: cardCount },
    (_, i) => cardCount - i
  )

  const currentCard =
    cardCount - rank + 1

  return (
    <div
      className="flex items-center gap-1.5"
      aria-label={
        `Card ${currentCard} of ${cardCount}`
      }
    >
      {ranks.map(r => (
        <span
          key={r}
          className="h-1.5 rounded-full bg-paper transition-[width,opacity] duration-200"
          style={{
            width: r === rank ? 18 : 6,

            opacity: r >= rank ? 1 : 0.3,
          }}
        />
      ))}
    </div>
  )
}
