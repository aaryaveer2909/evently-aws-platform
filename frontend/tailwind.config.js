/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      // ── Brand colours ────────────────────────────────────────────────────
      colors: {
        // Accent — deep orange-red
        accent: {
          DEFAULT: '#E84028',
          hover:   '#D03520',
          light:   '#FDF1EF',
        },
        // Surfaces
        canvas:  '#FAFAF8',   // page background — warm off-white
        surface: '#FFFFFF',   // card / panel background
        // Text
        ink: {
          DEFAULT: '#0F0F0E', // near-black body text
          muted:   '#6B6B68', // secondary / caption text
          faint:   '#AEADA9', // placeholders / disabled
        },
        // Border
        edge: {
          DEFAULT: '#E8E6E1', // default border
          strong:  '#C9C7C2', // hover / focus border
        },
        // Status — kept neutral to avoid neon look
        success: '#1A7F55',
        warning: '#B45309',
        danger:  '#C0392B',
      },

      // ── Typography ────────────────────────────────────────────────────────
      fontFamily: {
        display: ['Syne', 'sans-serif'],   // headings — geometric, bold
        body:    ['DM Sans', 'sans-serif'], // body — warm, readable
      },
      fontSize: {
        '2xs': ['0.625rem', { lineHeight: '0.875rem' }],
      },

      // ── Spacing extras ────────────────────────────────────────────────────
      spacing: {
        '18': '4.5rem',
        '22': '5.5rem',
        '88': '22rem',
        '128': '32rem',
      },

      // ── Border radius ─────────────────────────────────────────────────────
      borderRadius: {
        'xl':  '0.75rem',
        '2xl': '1rem',
        '3xl': '1.5rem',
      },

      // ── Shadows — warm tinted, not default grey ───────────────────────────
      boxShadow: {
        card:   '0 1px 3px 0 rgba(15,15,14,0.06), 0 1px 2px -1px rgba(15,15,14,0.06)',
        'card-hover': '0 4px 12px 0 rgba(15,15,14,0.10), 0 2px 4px -2px rgba(15,15,14,0.08)',
        focus:  '0 0 0 3px rgba(232,64,40,0.25)',
      },

      // ── Transitions ───────────────────────────────────────────────────────
      transitionTimingFunction: {
        'out-expo': 'cubic-bezier(0.16, 1, 0.3, 1)',
      },

      // ── Max widths ────────────────────────────────────────────────────────
      maxWidth: {
        '8xl': '88rem',
      },

      // ── Animation ─────────────────────────────────────────────────────────
      keyframes: {
        'fade-up': {
          '0%':   { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          '0%':   { opacity: '0' },
          '100%': { opacity: '1' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
      },
      animation: {
        'fade-up':  'fade-up 0.5s cubic-bezier(0.16, 1, 0.3, 1) both',
        'fade-in':  'fade-in 0.4s ease both',
        'shimmer':  'shimmer 1.5s infinite',
      },
    },
  },
  plugins: [],
}
