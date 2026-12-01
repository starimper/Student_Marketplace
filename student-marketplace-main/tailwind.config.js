/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      // Colors come from CSS variables (src/index.css) so the whole UI switches with the dark theme.
      colors: {
        ink: {
          'DEFAULT': 'rgb(var(--c-ink-default) / <alpha-value>)',
          '50': 'rgb(var(--c-ink-50) / <alpha-value>)',
          '100': 'rgb(var(--c-ink-100) / <alpha-value>)',
          '200': 'rgb(var(--c-ink-200) / <alpha-value>)',
          '300': 'rgb(var(--c-ink-300) / <alpha-value>)',
          '400': 'rgb(var(--c-ink-400) / <alpha-value>)',
          '500': 'rgb(var(--c-ink-500) / <alpha-value>)',
          '600': 'rgb(var(--c-ink-600) / <alpha-value>)',
          '700': 'rgb(var(--c-ink-700) / <alpha-value>)',
          '800': 'rgb(var(--c-ink-800) / <alpha-value>)',
          '900': 'rgb(var(--c-ink-900) / <alpha-value>)',
          '950': 'rgb(var(--c-ink-950) / <alpha-value>)'
        },
        chalk: 'rgb(var(--c-chalk) / <alpha-value>)',
        surface: 'rgb(var(--c-surface) / <alpha-value>)',
        night: {
          '800': '#2B3548',
          '900': '#1B2436',
          '950': '#111827'
        },
        cobalt: {
          'DEFAULT': '#2344D8',
          '50': 'rgb(var(--c-cobalt-50) / <alpha-value>)',
          '100': 'rgb(var(--c-cobalt-100) / <alpha-value>)',
          '200': 'rgb(var(--c-cobalt-200) / <alpha-value>)',
          '300': 'rgb(var(--c-cobalt-300) / <alpha-value>)',
          '400': '#5F83F7',
          '500': '#3A62EA',
          '600': '#2344D8',
          '700': '#1C36B4',
          '800': '#1B2F91',
          '900': '#1B2C75',
          '950': '#141C46'
        },
        sun: {
          'DEFAULT': '#F5B700',
          '50': 'rgb(var(--c-sun-50) / <alpha-value>)',
          '100': 'rgb(var(--c-sun-100) / <alpha-value>)',
          '200': 'rgb(var(--c-sun-200) / <alpha-value>)',
          '300': 'rgb(var(--c-sun-300) / <alpha-value>)',
          '400': '#FBC02D',
          '500': '#F5B700',
          '600': '#D99E00',
          '700': '#B37F00',
          '800': '#8C6200',
          '900': '#6B4B00'
        },
        mint: {
          'DEFAULT': '#1FA67A',
          '50': 'rgb(var(--c-mint-50) / <alpha-value>)',
          '100': 'rgb(var(--c-mint-100) / <alpha-value>)',
          '200': 'rgb(var(--c-mint-200) / <alpha-value>)',
          '300': 'rgb(var(--c-mint-300) / <alpha-value>)',
          '400': '#2FBF92',
          '500': '#1FA67A',
          '600': '#168A65',
          '700': '#146F53',
          '800': '#125944',
          '900': '#0F4737'
        },
        coral: {
          'DEFAULT': '#E5484D',
          '50': 'rgb(var(--c-coral-50) / <alpha-value>)',
          '100': 'rgb(var(--c-coral-100) / <alpha-value>)',
          '200': 'rgb(var(--c-coral-200) / <alpha-value>)',
          '300': 'rgb(var(--c-coral-300) / <alpha-value>)',
          '400': '#EC5F65',
          '500': '#E5484D',
          '600': '#CC3138',
          '700': '#A9272D',
          '800': '#8A2429',
          '900': '#722226'
        },
        primary: {
          '50': 'rgb(var(--c-primary-50) / <alpha-value>)',
          '100': 'rgb(var(--c-primary-100) / <alpha-value>)',
          '200': 'rgb(var(--c-primary-200) / <alpha-value>)',
          '300': 'rgb(var(--c-primary-300) / <alpha-value>)',
          '400': '#5F83F7',
          '500': '#3A62EA',
          '600': '#2344D8',
          '700': '#1C36B4',
          '800': '#1B2F91',
          '900': '#1B2C75',
          '950': '#141C46'
        },
        indigo: {
          '50': 'rgb(var(--c-indigo-50) / <alpha-value>)',
          '100': 'rgb(var(--c-indigo-100) / <alpha-value>)',
          '200': 'rgb(var(--c-indigo-200) / <alpha-value>)',
          '300': 'rgb(var(--c-indigo-300) / <alpha-value>)',
          '400': '#5F83F7',
          '500': '#3A62EA',
          '600': '#2344D8',
          '700': '#1C36B4',
          '800': '#1B2F91',
          '900': '#1B2C75',
          '950': '#141C46'
        },
        slate: {
          '50': 'rgb(var(--c-slate-50) / <alpha-value>)',
          '100': 'rgb(var(--c-slate-100) / <alpha-value>)',
          '200': 'rgb(var(--c-slate-200) / <alpha-value>)',
          '300': 'rgb(var(--c-slate-300) / <alpha-value>)',
          '400': 'rgb(var(--c-slate-400) / <alpha-value>)',
          '500': 'rgb(var(--c-slate-500) / <alpha-value>)',
          '600': 'rgb(var(--c-slate-600) / <alpha-value>)',
          '700': 'rgb(var(--c-slate-700) / <alpha-value>)',
          '800': 'rgb(var(--c-slate-800) / <alpha-value>)',
          '900': 'rgb(var(--c-slate-900) / <alpha-value>)',
          '950': 'rgb(var(--c-slate-950) / <alpha-value>)'
        },
        emerald: {
          '50': 'rgb(var(--c-emerald-50) / <alpha-value>)',
          '100': 'rgb(var(--c-emerald-100) / <alpha-value>)',
          '200': 'rgb(var(--c-emerald-200) / <alpha-value>)',
          '300': 'rgb(var(--c-emerald-300) / <alpha-value>)',
          '400': '#2FBF92',
          '500': '#1FA67A',
          '600': '#168A65',
          '700': '#146F53',
          '800': '#125944',
          '900': '#0F4737'
        },
        red: {
          '50': 'rgb(var(--c-red-50) / <alpha-value>)',
          '100': 'rgb(var(--c-red-100) / <alpha-value>)',
          '200': 'rgb(var(--c-red-200) / <alpha-value>)',
          '300': 'rgb(var(--c-red-300) / <alpha-value>)',
          '400': '#EC5F65',
          '500': '#E5484D',
          '600': '#CC3138',
          '700': '#A9272D',
          '800': '#8A2429',
          '900': '#722226'
        },
      },
      fontFamily: {
        sans: ['Manrope', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Bricolage Grotesque"', 'Manrope', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        xs: '0 1px 2px 0 rgb(22 33 58 / 0.05)',
      },
      borderRadius: {
        '4xl': '2rem',
      },
    },
  },
  plugins: [],
}
