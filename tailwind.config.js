/** @type {import('tailwindcss').Config} */
const c = (v) => `rgb(var(${v}) / <alpha-value>)`

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: {
          DEFAULT: c('--c-bg'),
          subtle: c('--c-bg-subtle'),
          card: c('--c-bg-card'),
          elevated: c('--c-bg-elevated'),
        },
        line: {
          DEFAULT: c('--c-line'),
          strong: c('--c-line-strong'),
        },
        ink: {
          DEFAULT: c('--c-ink'),
          soft: c('--c-ink-soft'),
          faint: c('--c-ink-faint'),
        },
        accent: {
          DEFAULT: c('--c-accent'),
          alt: c('--c-accent-alt'),
        },
        danger: c('--c-danger'),
        viz: {
          1: c('--c-viz-1'),
          2: c('--c-viz-2'),
          '1-ink': c('--c-viz-1-ink'),
          '2-ink': c('--c-viz-2-ink'),
        },
        signal: c('--c-signal'),
        btn: {
          DEFAULT: c('--c-btn'),
          hover: c('--c-btn-hover'),
          ink: c('--c-on-btn'),
        },
      },
      borderColor: {
        DEFAULT: 'rgb(var(--c-line) / 1)',
      },
      fontFamily: {
        display: ['"Chakra Petch"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['"Instrument Sans Variable"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"Martian Mono Variable"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
        dot: ['"Doto Variable"', '"Martian Mono Variable"', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        label: ['0.6875rem', { lineHeight: '1rem', letterSpacing: '0.08em' }],
        micro: ['0.625rem', { lineHeight: '0.875rem', letterSpacing: '0.1em' }],
      },
      maxWidth: {
        page: '1360px',
      },
      animation: {
        marquee: 'marquee var(--marquee-duration, 60s) linear infinite',
        'marquee-reverse': 'marquee var(--marquee-duration, 60s) linear infinite reverse',
        blink: 'blink 1.1s steps(2, start) infinite',
        pulse: 'led-pulse 2.4s ease-in-out infinite',
      },
      keyframes: {
        marquee: {
          '0%': { transform: 'translate3d(0,0,0)' },
          '100%': { transform: 'translate3d(-50%,0,0)' },
        },
        blink: {
          '0%, 49%': { opacity: '1' },
          '50%, 100%': { opacity: '0' },
        },
        'led-pulse': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.45' },
        },
      },
    },
  },
  plugins: [],
}
