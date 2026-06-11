export const brand = {
  primary: '#15803D',
  primaryBright: '#22C55E',
  vendor: '#EA580C',
  vendorBright: '#F97316',
  rating: '#F59E0B',
  success: '#22C55E',
  warning: '#F59E0B',
  error: '#EF4444',
  info: '#3B82F6',
};

export const lightColors = {
  mode: 'light',
  background: '#F8FAFC',
  backgroundAlt: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceAlt: '#F1F5F9',
  elevated: '#FFFFFF',
  charcoal: '#0F172A',
  text: '#0F172A',
  muted: '#475569',
  subtle: '#64748B',
  border: '#E2E8F0',
  nav: '#FFFFFF',
  navActive: brand.primary,
  navInactive: '#64748B',
  compareBackground: '#0F172A',
  compareText: '#FFFFFF',
  primary: brand.primary,
  primaryDark: '#166534',
  primarySoft: '#DCFCE7',
  secondary: brand.vendor,
  secondarySoft: '#FFEDD5',
  accent: brand.rating,
  accentSoft: '#FEF3C7',
  success: brand.success,
  warning: brand.warning,
  error: brand.error,
  info: brand.info,
  shadow: 'rgba(15, 23, 42, 0.08)',
};

export const darkColors = {
  mode: 'dark',
  background: '#0F172A',
  backgroundAlt: '#111827',
  surface: '#1E293B',
  surfaceAlt: '#111827',
  elevated: '#1E293B',
  charcoal: '#FFFFFF',
  text: '#FFFFFF',
  muted: '#94A3B8',
  subtle: '#CBD5E1',
  border: 'rgba(148, 163, 184, 0.18)',
  nav: '#1E293B',
  navActive: brand.primaryBright,
  navInactive: '#94A3B8',
  compareBackground: '#FFFFFF',
  compareText: '#0F172A',
  primary: brand.primary,
  primaryDark: brand.primaryBright,
  primarySoft: 'rgba(34, 197, 94, 0.14)',
  secondary: brand.vendor,
  secondarySoft: 'rgba(249, 115, 22, 0.16)',
  accent: brand.rating,
  accentSoft: 'rgba(245, 158, 11, 0.16)',
  success: brand.success,
  warning: brand.warning,
  error: brand.error,
  info: brand.info,
  shadow: 'rgba(0, 0, 0, 0.18)',
};

export const colors = lightColors;

export const radii = {
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
};

export const shadow = {
  borderWidth: 1,
  borderColor: lightColors.border,
  shadowColor: '#0F172A',
  shadowOpacity: 0.08,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 8 },
  elevation: 2,
};

export function getThemeColors(theme) {
  return theme === 'dark' ? darkColors : lightColors;
}

export function money(value, decimals = 2) {
  return `M ${Number(value || 0).toFixed(decimals)}`;
}
