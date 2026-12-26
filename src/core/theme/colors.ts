export const colors = {
  primary: '#bfcbff',
  primaryLight: 'rgba(191, 203, 255, 0.10)',
  primaryMuted: 'rgba(191, 203, 255, 0.25)',
  primaryGlow: 'rgba(191, 203, 255, 0.4)',
  primaryDark: '#93a5f4',
  onPrimary: '#1b2342',
  selection: '#2e375b',
  peach: '#ffc397',

  backgroundDark: '#10121c',
  surfaceDark: '#1a1d2a',
  cardDark: '#1a1d2a',
  neutralDark: '#232737',
  navBarDark: '#10121c',

  textPrimary: '#f5f5fc',
  textSecondary: '#a9aec3',
  textMuted: '#9299b4',
  textDanger: '#ff9896',

  borderSubtle: '#2b3040',
  borderGold: '#383e54',
  borderGoldLight: '#2b3040',

  successGreen: '#9de4c9',
  successGreenLight: 'rgba(157, 228, 201, 0.12)',
  dangerRed: '#ff8985',
  dangerRedLight: 'rgba(255, 137, 133, 0.12)',
  white: '#ffffff',
  black: '#000000',
  transparent: 'transparent',
} as const;

export type ColorKey = keyof typeof colors;
