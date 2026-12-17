import React from "react";

import {
  motion,
} from "framer-motion";

import {
  Disc3Icon,
  HomeIcon,
  SearchIcon,
  Library as LibraryIcon,
} from "lucide-react";

export type Tab =
  | "home"
  | "search"
  | "albums"
  | "library";

interface Props {
  active: Tab;
  onChange: (tab: Tab) => void;
}

const items: {
  key: Tab;
  label: string;
  Icon: typeof HomeIcon;
}[] = [
  {
    key: "home",
    label: "Home",
    Icon: HomeIcon,
  },
  {
    key: "search",
    label: "Search",
    Icon: SearchIcon,
  },
  {
    key: "albums",
    label: "Albums",
    Icon: Disc3Icon,
  },
  {
    key: "library",
    label: "Library",
    Icon: LibraryIcon,
  },
];

export function BottomNav({
  active,
  onChange,
}: Props) {
  return (
    <nav
      className="pointer-events-none relative z-50 flex w-full flex-shrink-0 justify-center px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))]"
      aria-label="Primary"
    >
      <div
        className="pointer-events-auto flex h-[64px] w-full max-w-[420px] items-center rounded-full border border-white/10 bg-black/85 px-2 shadow-[0_12px_40px_rgba(0,0,0,0.55)] backdrop-blur-2xl"
      >
        {items.map(
          ({
            key,
            label,
            Icon,
          }) => {
            const isActive =
              active === key;

            return (
              <motion.button
                key={key}
                type="button"
                onClick={() =>
                  onChange(key)
                }
                aria-current={
                  isActive
                    ? "page"
                    : undefined
                }
                className="group relative flex h-full min-w-0 flex-1 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                whileTap={{
                  scale: 0.92,
                }}
                transition={{
                  type: "spring",
                  stiffness: 500,
                  damping: 28,
                }}
              >
                {isActive ? (
                  <motion.span
                    layoutId="bottom-nav-active"
                    className="absolute inset-y-1.5 left-1 right-1 rounded-full bg-white/[0.10]"
                    transition={{
                      type: "spring",
                      stiffness: 420,
                      damping: 32,
                    }}
                    aria-hidden="true"
                  />
                ) : null}

                <span className="relative z-10 flex flex-col items-center justify-center gap-0.5">
                  <Icon
                    size={22}
                    strokeWidth={
                      isActive
                        ? 2.7
                        : 2
                    }
                    className={
                      isActive
                        ? "text-white"
                        : "text-neutral-400 transition-colors duration-150 group-hover:text-neutral-200"
                    }
                    fill="none"
                  />

                  <span
                    className={`text-[9px] leading-3 font-medium ${
                      isActive
                        ? "text-white"
                        : "text-neutral-400"
                    }`}
                  >
                    {label}
                  </span>
                </span>
              </motion.button>
            );
          }
        )}
      </div>
    </nav>
  );
}
