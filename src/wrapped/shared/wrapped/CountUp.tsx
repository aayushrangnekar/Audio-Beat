import React, { useEffect, useState } from 'react'
import { animate, useReducedMotion } from 'framer-motion'

/** A number that counts up to `to` once, after `delay` seconds. */
export function CountUp({ to, duration = 1.2, delay = 0.2 }: { to: number; duration?: number; delay?: number }) {
  const reduce = useReducedMotion()
  const [value, setValue] = useState(reduce ? to : 0)

  useEffect(() => {
    if (reduce) return setValue(to)
    const controls = animate(0, to, {
      duration,
      delay,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setValue(Math.round(v)),
    })
    return () => controls.stop()
  }, [to, duration, delay, reduce])

  return <span className="tabular-nums">{value.toLocaleString('en-US')}</span>
}
