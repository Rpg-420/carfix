import { Platform } from 'react-native';

// VibeFarsi «گرافیت»: near-black surfaces, white primary, amber brand.
export const colors = {
  background: '#0F0F11',
  card: '#17171A',
  cardElevated: '#1D1D21',
  popover: '#202024',
  foreground: '#F5F5F6',
  mutedForeground: '#9D9DA6',
  secondary: '#232327',
  muted: '#1B1B1F',
  accent: '#26262B',
  border: 'rgba(255,255,255,0.08)',
  input: 'rgba(255,255,255,0.11)',
  primary: '#F5F5F6',
  primaryForeground: '#17171A',
  brand: '#F4A62A',
  brandSoft: 'rgba(244,166,42,0.13)',
  brandForeground: '#2B1B05',
  success: '#4CC38A',
  successSoft: 'rgba(76,195,138,0.12)',
  warning: '#F2C14E',
  warningSoft: 'rgba(242,193,78,0.12)',
  destructive: '#F07575',
  destructiveSoft: 'rgba(240,117,117,0.12)',
  info: '#7AA7FF',
  infoSoft: 'rgba(122,167,255,0.12)',
  overlay: 'rgba(0,0,0,0.68)',
};

export const fonts = {
  regular: 'IRANSans-Regular',
  bold: 'IRANSans-Bold',
};

export const radius = {
  control: 10,
  field: 12,
  surface: 22,
  overlay: 26,
  pill: 999,
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const shadow = Platform.select({
  android: { elevation: 2 },
  default: {
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
  },
});