
import { useEffect, useRef } from 'react'

const TARGET_VOLUME = 0.8

const FADE_IN_DURATION = 700

const FADE_OUT_DURATION = 450

type PreparedAudio = {
  src: string
  element: HTMLAudioElement
}

type FadeMap = Map<
  HTMLAudioElement,
  number
>

/**
 * Select a random position in the song.
 *
 * Avoid the very beginning and end of
 * longer tracks whenever possible.
 */

function randomStartTime(
  duration: number
): number {
  if (
    !Number.isFinite(duration) ||
    duration <= 2
  ) {
    return 0
  }

  // Long songs:
  // Skip the first 15 seconds and leave
  // at least 30 seconds before the end.

  if (duration >= 90) {
    const start = 15

    const end = duration - 30

    return (
      start +
      Math.random() * (end - start)
    )
  }

  // Medium-length songs:
  // Skip the first 5 seconds and leave
  // at least 15 seconds before the end.

  if (duration >= 30) {
    const start = 5

    const end = duration - 15

    return (
      start +
      Math.random() * (end - start)
    )
  }

  // Short songs:
  // Choose a position in the first
  // half of the available duration.

  return Math.random() * duration * 0.5
}

/**
 * Prepare the random position once
 * for each audio element.
 */

function preparePosition(
  element: HTMLAudioElement,
  prepared: WeakSet<HTMLAudioElement>
) {
  if (prepared.has(element)) {
    return
  }

  if (
    !Number.isFinite(element.duration) ||
    element.duration <= 0
  ) {
    return
  }

  try {
    element.currentTime =
      randomStartTime(element.duration)

    prepared.add(element)
  } catch (error) {
    console.warn(
      'Unable to seek Wrapped audio:',
      error
    )
  }
}

/**
 * Cancel an existing volume animation.
 *
 * This prevents an old fade-in animation
 * from conflicting with a new fade-out.
 */

function cancelFade(
  element: HTMLAudioElement,
  fades: FadeMap
) {
  const frame = fades.get(element)

  if (frame !== undefined) {
    cancelAnimationFrame(frame)

    fades.delete(element)
  }
}

/**
 * Fade an audio element smoothly.
 */

function fade(
  element: HTMLAudioElement,
  target: number,
  duration: number,
  fades: FadeMap,
  onComplete?: () => void
) {
  cancelFade(element, fades)

  const from = element.volume

  const start = performance.now()

  const step = (now: number) => {
    const progress = Math.min(
      1,
      (now - start) / duration
    )

    element.volume = Math.max(
      0,
      Math.min(
        1,
        from +
          (target - from) * progress
      )
    )

    if (progress < 1) {
      const frame =
        requestAnimationFrame(step)

      fades.set(element, frame)
    } else {
      fades.delete(element)

      onComplete?.()
    }
  }

  const frame =
    requestAnimationFrame(step)

  fades.set(element, frame)
}

/**
 * Stop and release an audio element.
 */

function disposeAudio(
  element: HTMLAudioElement,
  fades: FadeMap
) {
  cancelFade(element, fades)

  element.onloadedmetadata = null

  element.onerror = null

  element.pause()

  element.removeAttribute('src')

  element.load()
}

/**
 * Plays background music during Wrapped.
 *
 * src:
 * The song associated with the current slide.
 *
 * preloadSrc:
 * An optional upcoming song to prepare silently
 * before reaching its slide.
 */

export function useStoryAudio(
  src: string | null,
  preloadSrc: string | null = null
) {
  const activeAudio =
    useRef<HTMLAudioElement | null>(null)

  const preparedAudio =
    useRef<PreparedAudio | null>(null)

  const retiringAudio =
    useRef<Set<HTMLAudioElement>>(
      new Set()
    )

  const preparedPositions =
    useRef<WeakSet<HTMLAudioElement>>(
      new WeakSet()
    )

  const fades =
    useRef<FadeMap>(new Map())

  const retryPlayback =
    useRef<(() => void) | null>(null)

  // --------------------------------------------------
  // PREPARE UPCOMING AUDIO
  // --------------------------------------------------

  useEffect(() => {
    if (
      !preloadSrc ||
      typeof Audio === 'undefined'
    ) {
      return
    }

    if (
      preparedAudio.current?.src ===
      preloadSrc
    ) {
      return
    }

    if (preparedAudio.current) {
      disposeAudio(
        preparedAudio.current.element,
        fades.current
      )

      preparedAudio.current = null
    }

    const element = new Audio()

    element.preload = 'auto'

    element.loop = true

    element.volume = 0

    element.onloadedmetadata = () => {
      preparePosition(
        element,
        preparedPositions.current
      )
    }

    element.onerror = () => {
      console.warn(
        'Unable to preload Wrapped audio'
      )
    }

    preparedAudio.current = {
      src: preloadSrc,
      element,
    }

    element.src = preloadSrc

    element.load()

    // Keep the prepared element available
    // when moving to the next slide.
    //
    // It will be consumed by the playback
    // effect below or released on unmount.

  }, [preloadSrc])

  // --------------------------------------------------
  // PLAY AUDIO FOR THE CURRENT SLIDE
  // --------------------------------------------------

  useEffect(() => {
    retryPlayback.current = null

    // Clean up any older audio that is still
    // fading after a rapid sequence of swipes.

    retiringAudio.current.forEach(element => {
      disposeAudio(
        element,
        fades.current
      )
    })

    retiringAudio.current.clear()

    // Fade out the previous slide's audio.

    const previous = activeAudio.current

    activeAudio.current = null

    if (previous) {
      previous.onloadedmetadata = null

      if (previous.paused) {
        disposeAudio(
          previous,
          fades.current
        )
      } else {
        retiringAudio.current.add(previous)

        fade(
          previous,
          0,
          FADE_OUT_DURATION,
          fades.current,

          () => {
            disposeAudio(
              previous,
              fades.current
            )

            retiringAudio.current.delete(
              previous
            )
          }
        )
      }
    }

    // Slides without background music
    // remain silent.

    if (
      !src ||
      typeof Audio === 'undefined'
    ) {
      return
    }

    let element: HTMLAudioElement

    // Reuse the audio that was prepared
    // while displaying the opening slide.

    if (
      preparedAudio.current?.src === src
    ) {
      element =
        preparedAudio.current.element

      preparedAudio.current = null
    } else {
      element = new Audio()

      element.preload = 'auto'

      element.loop = true

      element.volume = 0
    }

    activeAudio.current = element

    element.volume = 0

    let starting = false

    const startPlayback = () => {
      if (
        activeAudio.current !== element ||
        starting
      ) {
        return
      }

      starting = true

      preparePosition(
        element,
        preparedPositions.current
      )

      element
        .play()
        .then(() => {
          starting = false

          // Ignore delayed playback promises
          // after leaving the slide.

          if (
            activeAudio.current !== element
          ) {
            return
          }

          retryPlayback.current = null

          fade(
            element,
            TARGET_VOLUME,
            FADE_IN_DURATION,
            fades.current
          )
        })
        .catch(error => {
          starting = false

          if (
            activeAudio.current !== element
          ) {
            return
          }

          // Android WebView may restrict
          // automatic audio playback.
          //
          // Retry on the next user interaction.

          if (
            error instanceof DOMException &&
            error.name === 'NotAllowedError'
          ) {
            retryPlayback.current =
              startPlayback
          } else {
            console.warn(
              'Wrapped audio playback failed:',
              error
            )
          }
        })
    }

    element.onloadedmetadata = () => {
      if (
        activeAudio.current !== element
      ) {
        return
      }

      preparePosition(
        element,
        preparedPositions.current
      )

      startPlayback()
    }

    element.onerror = () => {
      if (
        activeAudio.current !== element
      ) {
        return
      }

      retryPlayback.current = null

      console.warn(
        'Unable to load Wrapped song:',
        element.error?.message
      )
    }

    if (!element.getAttribute('src')) {
      element.src = src

      element.load()
    }

    // Metadata may already be available
    // from the preparation stage.

    if (
      element.readyState >= 1
    ) {
      startPlayback()
    }

  }, [src])

  // --------------------------------------------------
  // RETRY IF AUTOPLAY IS BLOCKED
  // --------------------------------------------------

  useEffect(() => {
    const retry = () => {
      retryPlayback.current?.()
    }

    document.addEventListener(
      'pointerup',
      retry
    )

    document.addEventListener(
      'keydown',
      retry
    )

    return () => {
      document.removeEventListener(
        'pointerup',
        retry
      )

      document.removeEventListener(
        'keydown',
        retry
      )
    }
  }, [])

  // --------------------------------------------------
  // CLEAN UP WHEN WRAPPED CLOSES
  // --------------------------------------------------

  useEffect(() => {
    return () => {
      retryPlayback.current = null

      if (activeAudio.current) {
        disposeAudio(
          activeAudio.current,
          fades.current
        )

        activeAudio.current = null
      }

      if (preparedAudio.current) {
        disposeAudio(
          preparedAudio.current.element,
          fades.current
        )

        preparedAudio.current = null
      }

      retiringAudio.current.forEach(element => {
        disposeAudio(
          element,
          fades.current
        )
      })

      retiringAudio.current.clear()

      fades.current.forEach(frame => {
        cancelAnimationFrame(frame)
      })

      fades.current.clear()
    }
  }, [])
}
