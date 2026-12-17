import React from 'react'
import { motion } from 'framer-motion'

export function WrappedCard({ year, onStart, big = false }: { year: number; onStart?: () => void; big?: boolean }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl bg-lime text-ink ${big ? 'p-6 pt-10' : 'p-5'}`}>
      {/* Stacked year numerals as the card's graphic */}
      <span
        aria-hidden
        className={`pointer-events-none absolute -right-3 font-display font-extrabold leading-none text-ink/10 ${big ? '-bottom-6 text-[150px]' : '-bottom-5 text-[120px]'}`}
      >
        {String(year).slice(-2)}
      </span>
      <div className="relative">
        <h2 className={`font-display font-extrabold leading-[0.95] tracking-tight ${big ? 'text-[44px]' : 'text-[34px]'}`}>
          Your {year}
          <br />
          Wrapped
        </h2>
        <p className={`mt-2 font-medium ${big ? 'text-base' : 'text-sm'}`}>Dive into your year in listening.</p>
        <motion.button
          type="button"
          onClick={onStart}
          whileTap={{ scale: 0.96 }}
          transition={{ duration: 0.12 }}
          className={`mt-5 inline-flex items-center rounded-full bg-ink font-semibold text-paper transition-colors duration-150 hover:bg-violet ${big ? 'h-12 px-7 text-base' : 'h-11 px-6 text-sm'}`}
        >
          Let’s go
        </motion.button>
      </div>
    </div>
  )
}
