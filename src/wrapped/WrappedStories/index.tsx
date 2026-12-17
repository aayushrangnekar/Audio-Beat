
import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

import BuckleUp from '../BuckleUp'
import FirstSong from '../FirstSong'
import Tally from '../Tally'
import MinutesListened from '../MinutesListened'
import AgeTeaser from '../AgeTeaser'
import ListeningAge from '../ListeningAge'
import TopSongs from '../TopSongs'
import MonthlyTop from '../MonthlyTop'
import ArtistCount from '../ArtistCount'
import CardPack from '../CardPack'
import TopArtistCard from '../TopArtistCard'

import {
  firstPlay,
  artistByRank,
  topArtists,
  topSong,
  type WrappedStats,
} from '../shared/wrapped/data'

import { useStoryAudio } from '../shared/wrapped/useStoryAudio'

const BUCKLE_UP = 'tn7DaC9mKu9uiYJfP9FvvQ'
const FIRST_SONG = 'mHukCYG2TT3K5WnRx4xV1Y'
const TALLY = 'pztrQkMbydg5QjCJgKkmLL'
const MINUTES = 'iz4t2CGvq6ropvFLWF6uzM'
const AGE_TEASER = 'jh1LTYwT3xbUMJwyqE7Upm'
const LISTENING_AGE = 'd755FkTZoAQsh2TBpUEJ1z'
const TOP_SONGS = 'vwbNx7CZti5iqma9r6H1ei'
const MONTHLY = 't9FBtxgUXx2FSaZkuosPUR'
const ARTIST_COUNT = 'ntPDM6kDKetVsL5FuTu9hS'
const CARD_PACK = 'jmPmvtXMFNyHANZPyCT8Pe'
const ARTIST_CARD = 'nQyM1uVScvyux567ki24bB'

const STORY = [
  BUCKLE_UP,
  FIRST_SONG,
  TALLY,
  MINUTES,
  AGE_TEASER,
  LISTENING_AGE,
  TOP_SONGS,
  MONTHLY,
  ARTIST_COUNT,
  CARD_PACK,
  ARTIST_CARD,
]

type Props = {
  username: string
  year: number
  stats: WrappedStats
  onExit: () => void
  onComplete: () => void
}

const ease = [0.23, 1, 0.32, 1] as const

const variants = {
  enter: (d: number) =>
    d === 0
      ? {
          y: 40,
          scale: 0.96,
          opacity: 0,
        }
      : {
          y: d > 0 ? '100%' : '-30%',
          scale: 1,
          opacity: d > 0 ? 1 : 0.6,
        },

  center: {
    y: 0,
    scale: 1,
    opacity: 1,
  },

  exit: (d: number) =>
    d === 0
      ? {
          opacity: 0,
          scale: 0.98,
        }
      : {
          y: d > 0 ? '-30%' : '100%',
          opacity: d > 0 ? 0.6 : 1,
        },
}

export default function Wrapped(props: Props) {
  const {
    username,
    year,
    stats,
    onExit,
    onComplete,
  } = props

  const cardCount = topArtists.length

  const [screen, setScreen] =
    useState(BUCKLE_UP)

  const [rank, setRank] =
    useState(Math.max(1, cardCount))

  const [dir, setDir] =
    useState(0)

  const [replayKey, setReplayKey] =
    useState(0)

  const go = (
    next: string,
    d: number
  ) => {
    setDir(d)
    setScreen(next)
  }

  const at = STORY.indexOf(screen)

  const next = () => {
    if (
      at >= 0 &&
      at < STORY.length - 1
    ) {
      go(STORY[at + 1], 1)
    }
  }

  const prev = () => {
    if (at > 0) {
      go(STORY[at - 1], -1)
    }
  }

  // Closing early does not mark
  // Wrapped as completed.

  const close = () => {
    onExit()
  }

  // Done is available only at the end.

  const finish = () => {
    onComplete()
    onExit()
  }

  // Replay is also available only
  // after reaching the final card.

  const replay = () => {
    onComplete()

    setRank(
      Math.max(1, cardCount)
    )

    setReplayKey(
      value => value + 1
    )

    go(BUCKLE_UP, 0)
  }

  // --------------------------------------------------
  // WRAPPED BACKGROUND MUSIC
  // --------------------------------------------------
  //
  // First Song:
  // Play a random section of the actual first song.
  //
  // Tally and Minutes:
  // Play the year's most-played song continuously.
  //
  // Artist Cards:
  // Play each artist's most-played song.
  //
  // All remaining slides:
  // Silence.

  const audio =
    screen === FIRST_SONG
      ? firstPlay.song.audio || null

      : screen === TALLY ||
        screen === MINUTES
        ? topSong.audio || null

        : screen === ARTIST_CARD
          ? artistByRank(rank)?.audio || null

          : null

  // Prepare the first song while the opening
  // Buckle Up slide is being displayed.

  const preloadAudio =
    screen === BUCKLE_UP
      ? firstPlay.song.audio || null
      : null

  useStoryAudio(
    audio,
    preloadAudio
  )

  const common = {
    year,

    index: Math.max(at, 0),

    onNext: next,

    onPrev: prev,

    onClose: close,
  }

  const render = () => {
    switch (screen) {
      case BUCKLE_UP:
        return (
          <BuckleUp
            {...common}
            username={username}
          />
        )

      case FIRST_SONG:
        return (
          <FirstSong
            {...common}
            playedAt={
              stats.firstPlay?.startedAt ?? ''
            }
          />
        )

      case TALLY:
        return <Tally {...common} />

      case MINUTES:
        return (
          <MinutesListened
            {...common}
            minutes={stats.minutes}
          />
        )

      case AGE_TEASER:
        return <AgeTeaser {...common} />

      case LISTENING_AGE:
        return (
          <ListeningAge
            {...common}
            averageReleaseYear={
              stats.averageReleaseYear
            }
          />
        )

      case TOP_SONGS:
        return <TopSongs {...common} />

      case MONTHLY:
        return <MonthlyTop {...common} />

      case ARTIST_COUNT:
        return (
          <ArtistCount
            {...common}
            artistCount={stats.artistCount}
            cardCount={cardCount}
          />
        )

      case CARD_PACK:
        return (
          <CardPack
            key={`pack-${replayKey}`}
            year={year}
            index={at}
            cardCount={cardCount}
            onClose={close}
            onRip={() => {
              setRank(
                Math.max(1, cardCount)
              )

              go(ARTIST_CARD, 0)
            }}
          />
        )

      case ARTIST_CARD:
        return (
          <TopArtistCard
            key={`cards-${replayKey}`}
            year={year}
            index={at}
            rank={rank}
            cardCount={cardCount}
            onNext={() =>
              setRank(
                r => Math.max(1, r - 1)
              )
            }
            onReplay={replay}
            onDone={finish}
            onClose={close}
          />
        )

      default:
        return null
    }
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-ink">
      <AnimatePresence
        initial={false}
        custom={dir}
      >
        <motion.div
          key={`${replayKey}-${screen}`}
          custom={dir}
          variants={variants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{
            duration: 0.3,
            ease,
          }}
          className="absolute inset-0"
        >
          {render()}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
