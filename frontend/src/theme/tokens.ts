export const Colors = {
  paper: '#FDFCFB',
  ink: '#1C1917',
  stone50: '#F5F5F4',
  stone100: '#E7E5E4',
  stone200: '#D6D3D1',
  stone500: '#78716C',
  primary: '#A2CB8B',
  primarySoft: '#EEFBE7',
  primaryBorder: '#C7EABB',
  secondary: '#F59E0B',
  secondarySoft: '#FEF3C7',
  secondaryBorder: '#FDE68A',
  accent: '#5A9E3A',
  danger: '#DC2626',
  success: '#16A34A',
  warning: '#EA580C',
} as const;

export const Radius = {
  soft: 14,
  calm: 24,
  hero: 32,
} as const;

export const Space = {
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const Typography = {
  thai: {
    regular: 'Sarabun_400Regular',
    medium: 'Sarabun_500Medium',
    semibold: 'Sarabun_600SemiBold',
    bold: 'Sarabun_700Bold',
  },
  en: {
    display: 'Sarabun_700Bold',
    title: 'Sarabun_700Bold',
    label: 'Sarabun_700Bold',
    body: 'Sarabun_400Regular',
  },
} as const;
