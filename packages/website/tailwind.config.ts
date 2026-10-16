import type { Config } from 'tailwindcss';

export default {
  darkMode: ['class'],
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/**/*.{js,ts,jsx,tsx,mdx}',
    './game/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        chart: {
          '1': 'hsl(var(--chart-1))',
          '2': 'hsl(var(--chart-2))',
          '3': 'hsl(var(--chart-3))',
          '4': 'hsl(var(--chart-4))',
          '5': 'hsl(var(--chart-5))',
        },
        redzone: {
          primary: '#dc2626',
          secondary: '#fbbf24',
          dark: '#1a0a0a',
          darker: '#0f0505',
          darkest: '#7f1d1d',
        },
        broadcast: {
          page: 'var(--bc-page)',
          surface: 'var(--bc-surface)',
          raised: 'var(--bc-raised)',
          line: 'var(--bc-line)',
          ink: 'var(--bc-ink)',
          muted: 'var(--bc-muted)',
          amber: 'var(--bc-amber)',
          live: 'var(--bc-live)',
          loss: 'var(--bc-loss)',
        },
        site: {
          page: '#0f0505',
          surface: '#1a0a0a',
          band: '#140707',
          field: '#120707',
          footer: '#0a0303',
          header: 'rgba(10, 3, 3, 0.94)',
          rule: '#2a1313',
          divider: '#2e1717',
          edge: '#3a1c1c',
          outline: '#4a2a2a',
          text: '#f3eaea',
          lede: '#d6c6c6',
          body: '#c4b2b2',
          muted: '#a89494',
          placeholder: '#7d6767',
          red: '#dc2626',
          'red-hover': '#b91c1c',
          amber: '#fbbf24',
          'amber-light': '#fde68a',
          error: '#f87171',
          'error-edge': '#ef4444',
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      fontFamily: {
        display: ['var(--font-display)', 'Arial Narrow', 'sans-serif'],
        site: ['var(--font-site-sans)', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        'accordion-down': {
          from: { height: '0' },
          to: { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: '0' },
        },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
} satisfies Config;
