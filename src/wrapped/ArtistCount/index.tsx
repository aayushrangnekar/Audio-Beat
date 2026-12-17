
import { motion } from 'framer-motion'

import { StorySlide } from '../shared/wrapped/StorySlide'
import { CountUp } from '../shared/wrapped/CountUp'

type Props = Partial<typeof args> & {
  index?: number
  onNext?: () => void
  onPrev?: () => void
  onClose?: () => void
}

const ease = [0.23, 1, 0.32, 1] as const

const numberWords = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
]

export default function ArtistCount(
  props: Props
) {
  const {
    year,
    artistCount,
    cardCount,
    index = 8,
    onNext,
    onPrev,
    onClose,
  } = {
    ...args,
    ...props,
  }

  const count = Number.isFinite(artistCount)
    ? Math.max(
        0,
        Math.round(artistCount)
      )
    : 0

  const cards = Number.isFinite(cardCount)
    ? Math.min(
        5,
        Math.max(
          0,
          Math.round(cardCount)
        )
      )
    : 0

  const caption =
    cards === 0
      ? 'No artist metadata was available for your tracks.'
      : cards === 1
        ? 'Your top artist is sealed inside.'
        : `Your top ${numberWords[cards]} are sealed inside.`

  const numberSize =
    count >= 10000
      ? 'text-[76px] sm:text-[110px]'
      : count >= 1000
        ? 'text-[100px] sm:text-[140px]'
        : 'text-[150px] sm:text-[200px]'

  return (
    <StorySlide
      index={index}
      year={year}
      bg="#ff4fa3"
      fg="#0d0d0f"
      onNext={onNext}
      onPrev={onPrev}
      onClose={onClose}
    >
      <div className="flex flex-1 flex-col justify-center">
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
          className="font-display text-3xl font-bold"
        >
          You listened to
        </motion.p>

        <motion.p
          initial={{
            opacity: 0,
            scale: 0.96,
          }}
          animate={{
            opacity: 1,
            scale: 1,
          }}
          transition={{
            duration: 0.3,
            ease,
            delay: 0.12,
          }}
          className={`origin-left font-display ${numberSize} font-extrabold leading-[0.85] tracking-tighter`}
        >
          <CountUp
            to={count}
            delay={0.2}
            duration={1.1}
          />
        </motion.p>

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
            delay: 0.25,
          }}
          className="font-display text-3xl font-bold"
        >
          {count === 1 ? 'artist.' : 'artists.'}
        </motion.p>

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
            delay: 1.3,
          }}
          className="mt-10 max-w-xs font-display text-2xl font-bold leading-tight"
        >
          {caption}
        </motion.p>
      </div>
    </StorySlide>
  )
}

export const args = {
  year: new Date().getFullYear(),
  artistCount: 0,
  cardCount: 0,
}

export const argTypes = {
  year: { control: 'number' },
  artistCount: { control: 'number' },
  cardCount: { control: 'number' },
}
