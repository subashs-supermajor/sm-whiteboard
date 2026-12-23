import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
      colors: {
        milanote: {
          canvas: '#ebedee',
          canvasAlt: '#e9ebec',
          blue: '#5882f8',
          blueHover: '#466ee6',
          mauve: '#d3abb4',
          mauveDark: '#9a757c',
          dark: '#1b2536',
          muted: '#a3a7ae',
          border: '#dfe1e2',
          headerBorder: '#ededef',
          divider: '#d1d3d6',
          surface: '#ffffff',
        },
      },
      spacing: {
        'header': '52px',
        'sidebar': '72px',
        'grid': '60px',
      },
      boxShadow: {
        'card': '0 1px 3px rgba(0, 0, 0, 0.05), 0 4px 12px rgba(0, 0, 0, 0.03)',
        'card-hover': '0 4px 12px rgba(0, 0, 0, 0.08), 0 1px 3px rgba(0, 0, 0, 0.06)',
        'dropdown': '0 8px 24px rgba(27, 37, 54, 0.12), 0 2px 6px rgba(27, 37, 54, 0.04)',
      },
    },
  },
  plugins: [],
}

export default config
