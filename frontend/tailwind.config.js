/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./App.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        ink: '#1C1917',
        paper: '#FDFCFB',
        primary: '#A78BFA',
        primarySoft: '#F3E8FF',
        primaryBorder: '#E9D5FF',
        secondary: '#F59E0B',
        secondarySoft: '#FEF3C7',
        secondaryBorder: '#FDE68A',
        stone: {
          50: '#F5F5F4',
          100: '#E7E5E4',
          200: '#D6D3D1',
          500: '#78716C',
        },
        accent: '#8B5CF6',
        danger: '#DC2626',
        success: '#16A34A',
        warning: '#EA580C',
      },
      fontFamily: {
        thai: ['Sarabun_400Regular'],
        thaiMedium: ['Sarabun_500Medium'],
        thaiSemiBold: ['Sarabun_600SemiBold'],
        thaiBold: ['Sarabun_700Bold'],
        en: ['Lato_400Regular'],
        enBold: ['Lato_700Bold'],
        enBlack: ['Lato_900Black'],
      },
      borderRadius: {
        soft: '14px',
        calm: '24px',
        hero: '32px',
      },
    },
  },
  plugins: [],
}
