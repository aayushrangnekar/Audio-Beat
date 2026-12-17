
import { motion } from 'framer-motion'

import { StorySlide } from '../shared/wrapped/StorySlide'
import { CountUp } from '../shared/wrapped/CountUp'
import { topSong } from '../shared/wrapped/data'

type Props = Partial<typeof args> & {
  index?: number
  onNext?: () => void
  onPrev?: () => void
  onClose?: () => void
}

const ease = [0.23, 1, 0.32, 1] as const

export default function MinutesListened(
  props: Props
) {
  const {
    year,
    minutes,
    index = 3,
    onNext,
    onPrev,
    onClose,
  } = {
    ...args,
    ...props,
  }

  const safeMinutes = Number.isFinite(minutes)
    ? Math.max(0, Math.round(minutes))
    : 0

  const hours = safeMinutes / 60

  const hourText = hours.toLocaleString(
    'en-US',
    {
      maximumFractionDigits: 2,
    }
  )

  const numberSize =
    String(safeMinutes.toLocaleString('en-US')).length > 7
      ? 'text-[64px] sm:text-[100px]'
      : String(safeMinutes.toLocaleString('en-US')).length > 5
        ? 'text-[80px] sm:text-[120px]'
        : 'text-[96px] sm:text-[140px]'

  return (
    <StorySlide
      index={index}
      year={year}
      bg="#c8f43a"
      fg="#0d0d0f"
      nowPlaying={
        `${topSong.title} · ${topSong.artist}`
      }
      onNext={onNext}
      onPrev={onPrev}
      onClose={onClose}
    >
      <div className="flex flex-1 flex-col items-center justify-center text-center">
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
          Good job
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
            delay: 0.15,
          }}
          className={`mt-2 font-display ${numberSize} font-extrabold leading-none tracking-tighter`}
        >
          <CountUp
            to={safeMinutes}
            delay={0.2}
            duration={1.3}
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
            delay: 0.3,
          }}
          className="mt-2 font-display text-3xl font-bold"
        >
          {safeMinutes === 1
            ? 'minute listened'
            : 'minutes listened'}
        </motion.p>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{
            duration: 0.25,
            delay: 1.4,
          }}
          className="mt-8 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-lime"
        >
          That’s about {hourText}{' '}
          {hours === 1 ? 'hour' : 'hours'} of music
        </motion.p>
      </div>
    </StorySlide>
  )
}

export const args = {
  year: new Date().getFullYear(),
  minutes: 0,
}

export const argTypes = {
  year: { control: 'number' },
  minutes: { control: 'number' },
}
