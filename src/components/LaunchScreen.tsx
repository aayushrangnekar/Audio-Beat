import { motion } from "framer-motion";

const LAUNCH_STYLES = `
  @keyframes ab-water-ripple {
    0% {
      opacity: 0;
      transform: scale(0.05);
    }

    15% {
      opacity: 0.8;
    }

    45% {
      opacity: 0.4;
    }

    100% {
      opacity: 0;
      transform: scale(1.5);
    }
  }

  @keyframes ab-water-reveal {
    from {
      opacity: 0.15;
      transform: scale(0.96);
    }

    to {
      opacity: 1;
      transform: scale(1);
    }
  }

  .ab-water-ripple {
    animation:
      ab-water-ripple
      550ms
      cubic-bezier(0.15, 0.55, 0.35, 1)
      both;
  }

  .ab-water-brand {
    animation:
      ab-water-reveal
      260ms
      cubic-bezier(0.22, 1, 0.36, 1)
      both;

    transform-origin: center;
  }

  @media (prefers-reduced-motion: reduce) {
    .ab-water-ripple {
      display: none !important;
    }

    .ab-water-brand {
      animation: none !important;
    }
  }
`;

const RIPPLES = [
  { delay: 0, color: "#d9b4ff", width: 1.5 },
  { delay: 65, color: "#a78bfa", width: 1 },
  { delay: 130, color: "#e4b6ec", width: 1 },
];

export function LaunchScreen() {
  return (
    <motion.div
      role="status"
      aria-label="Audio Beat is opening"
      className="fixed inset-0 z-[100] grid place-items-center overflow-hidden bg-[#07070c]"
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
    >
      <style>{LAUNCH_STYLES}</style>

      {/* Static ambient background */}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: `
            radial-gradient(
              ellipse at 50% 45%,
              #23152f 0%,
              #110d1a 28%,
              #07070c 65%
            )
          `,
        }}
      />

      {/* Perfectly centred branding group */}

      <div className="ab-water-brand relative flex w-full flex-col items-center justify-center px-6 text-center">

        {/* Upper tagline */}

        <p
          className="relative z-10 select-none whitespace-nowrap text-center text-[10px] font-semibold uppercase text-[#c5b5d8]"
          style={{
            letterSpacing: "0.35em",
            paddingLeft: "0.35em",
          }}
        >
          Listen Without Limits
        </p>

        {/* Centred logo and ripple origin */}

        <div className="relative mt-6 grid h-[150px] w-[150px] shrink-0 place-items-center">

          {/* Expanding water waves */}

          {RIPPLES.map((ripple, index) => (
            <div
              key={index}
              aria-hidden="true"
              className="pointer-events-none absolute grid h-0 w-0 place-items-center"
            >
              <div
                className="ab-water-ripple absolute h-[350px] w-[350px] rounded-full"
                style={{
                  borderStyle: "solid",
                  borderWidth: ripple.width,
                  borderColor: ripple.color,
                  animationDelay: `${ripple.delay}ms`,
                }}
              />
            </div>
          ))}

          {/* Optically centred metallic music logo */}

          <svg
            aria-hidden="true"
            viewBox="0 0 120 120"
            preserveAspectRatio="xMidYMid meet"
            className="relative z-10 block h-[132px] w-[132px]"
          >
            <defs>
              <linearGradient
                id="ab-water-metallic"
                x1="0%"
                y1="0%"
                x2="90%"
                y2="100%"
              >
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="35%" stopColor="#ebd9ff" />
                <stop offset="65%" stopColor="#ba91ea" />
                <stop offset="100%" stopColor="#efb8eb" />
              </linearGradient>
            </defs>

            {/* Correct the artwork's internal alignment */}

            <g transform="translate(5 5)">
              <path
                d="M42 88 V27 L99 12 V76"
                stroke="url(#ab-water-metallic)"
                strokeWidth="9"
                strokeLinejoin="round"
                fill="none"
              />

              <path
                d="M37 24 L104 7 L104 27 L37 44 Z"
                fill="url(#ab-water-metallic)"
              />

              <ellipse
                cx="27"
                cy="89"
                rx="21"
                ry="14"
                transform="rotate(-22 27 89)"
                fill="url(#ab-water-metallic)"
              />

              <ellipse
                cx="84"
                cy="77"
                rx="21"
                ry="14"
                transform="rotate(-22 84 77)"
                fill="url(#ab-water-metallic)"
              />
            </g>
          </svg>
        </div>

        {/* Perfectly centred application name */}

        <h1 className="relative z-10 mt-4 w-full select-none whitespace-nowrap text-center text-[44px] font-extrabold leading-tight tracking-[-0.055em] text-[#f6f2fb]">
          Audio
          <span className="text-[#d1b8ef]">
            {" "}Beat
          </span>
        </h1>

        {/* Lower tagline */}

        <p
          className="relative z-10 mt-2.5 select-none whitespace-nowrap text-center text-[13px] font-normal text-[#a99bb9]"
          style={{
            letterSpacing: "0.23em",
            paddingLeft: "0.23em",
          }}
        >
          Feel Every Beat
        </p>
      </div>
    </motion.div>
  );
}
