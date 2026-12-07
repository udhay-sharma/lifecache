import { MD3DarkTheme, MD3LightTheme } from 'react-native-paper';

export const palettes = {
  dark: {
    background: '#09090A', surface: '#151516', text: '#F3F2EF', secondary: '#9A978F',
    border: '#34332F', accent: '#E2C7B2', accentSoft: '#2B211B', onAccent: '#2A1A10',
  },
  light: {
    background: '#F5F8F8', surface: '#FFFFFF', text: '#14201F', secondary: '#5A6B6A',
    border: '#D3DEDD', accent: '#0F6F78', accentSoft: '#DDF0F1', onAccent: '#FFFFFF',
  },
};

const statusPalettes = {
  dark: {
    neutral: { foreground: '#C9C6BE', background: '#242423', node: '#8A867E' },
    warning: { foreground: '#F58FA6', background: '#2A141B', node: '#F58FA6' },
    conflict: { foreground: '#FFA3B5', background: '#3A1A22', node: '#F58FA6' },
  },
  light: {
    neutral: { foreground: '#3F4B4A', background: '#E6ECEB', node: '#8A9695' },
    warning: { foreground: '#B4234A', background: '#FDEBEF', node: '#B4234A' },
    conflict: { foreground: '#8F1D2C', background: '#F9DDE2', node: '#B4234A' },
  },
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const fontSize = { caption: 12, secondary: 14, body: 16, title: 20, hero: 28 };
export const cardRadius = 14;
export const touchTarget = 48;

export type ColorScheme = 'light' | 'dark';

export function buildTheme(scheme: ColorScheme) {
  const colors = palettes[scheme];
  const tones = statusPalettes[scheme];
  const status = {
    neutral: tones.neutral,
    evidence: { foreground: colors.accent, background: colors.accentSoft, node: colors.accent },
    inferred: tones.neutral,
    warning: tones.warning,
    conflict: tones.conflict,
  };

  const base = scheme === 'dark' ? MD3DarkTheme : MD3LightTheme;
  const inverse = palettes[scheme === 'dark' ? 'light' : 'dark'];

  const paperTheme = {
    ...base,
    roundness: cardRadius,
    colors: {
      ...base.colors,
      primary: colors.accent, onPrimary: colors.onAccent,
      primaryContainer: colors.accentSoft, onPrimaryContainer: colors.accent,
      secondary: colors.accent, onSecondary: colors.onAccent,
      secondaryContainer: colors.accentSoft, onSecondaryContainer: colors.accent,
      tertiary: colors.accent, onTertiary: colors.onAccent,
      tertiaryContainer: colors.accentSoft, onTertiaryContainer: colors.accent,
      background: colors.background, onBackground: colors.text,
      surface: colors.surface, onSurface: colors.text,
      surfaceVariant: tones.neutral.background, onSurfaceVariant: colors.secondary,
      surfaceDisabled: colors.text + '1F', onSurfaceDisabled: colors.text + '61',
      outline: colors.border, outlineVariant: colors.border,
      error: tones.conflict.foreground, onError: tones.conflict.background,
      errorContainer: tones.conflict.background, onErrorContainer: tones.conflict.foreground,
      inverseSurface: inverse.surface, inverseOnSurface: inverse.text, inversePrimary: inverse.accent,
      shadow: palettes.dark.background, scrim: palettes.dark.background,
      backdrop: palettes.dark.background + '66',
      elevation: {
        level0: 'transparent', level1: colors.surface, level2: colors.surface,
        level3: colors.surface, level4: colors.surface, level5: colors.surface,
      },
    },
  };

  return { scheme, colors, status, paperTheme };
}

export type AppTheme = ReturnType<typeof buildTheme>;
export type StatusTone = keyof AppTheme['status'];
