import { MD3LightTheme } from 'react-native-paper';

export const colors = {
  background: '#F7F6F3',
  surface: '#FFFFFF',
  text: '#15171A',
  secondary: '#6B6F76',
  border: '#E4E2DC',
};

export const status = {
  neutral: { foreground: '#3F4650', background: '#ECEEF1', node: '#8A8F98' },
  evidence: { foreground: '#14583A', background: '#E3F3EA', node: '#1F7A4D' },
  inferred: { foreground: '#43359A', background: '#ECE9FB', node: '#5B4BC4' },
  warning: { foreground: '#7A4C00', background: '#FBEFD5', node: '#B26A00' },
  conflict: { foreground: '#7A1F18', background: '#FBE9E7', node: '#B3261E' },
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const fontSize = { caption: 12, secondary: 14, body: 16, title: 20, hero: 28 };
export const cardRadius = 14;
export const touchTarget = 48;

export const paperTheme = {
  ...MD3LightTheme,
  roundness: cardRadius,
  colors: {
    ...MD3LightTheme.colors,
    primary: colors.text,
    onPrimary: colors.surface,
    background: colors.background,
    onBackground: colors.text,
    surface: colors.surface,
    onSurface: colors.text,
    onSurfaceVariant: colors.secondary,
    outline: colors.border,
    outlineVariant: colors.border,
  },
};
