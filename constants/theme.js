export const colors = {
  background: '#F8F8F7',
  surface: '#FFFFFF',
  charcoal: '#1A1A1A',
  muted: '#737373',
  border: '#E5E5E5',
  primary: '#3A7D44',
  primaryDark: '#2D6536',
  primarySoft: '#DCF2E0',
  secondary: '#E07A5F',
  secondarySoft: '#FBE8E6',
  accent: '#F2C94C',
  accentSoft: '#FEF7C3',
  success: '#22C55E',
  warning: '#EAB308',
  error: '#EF4444',
};

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
};

export const shadow = {
  borderWidth: 1,
  borderColor: colors.border,
};

export function money(value, decimals = 2) {
  return `M ${Number(value || 0).toFixed(decimals)}`;
}
