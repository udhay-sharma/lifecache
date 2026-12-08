import { MD3DarkTheme, MD3LightTheme } from 'react-native-paper';

export const palettes = {
  dark: {
    background: '#070C0B', surface: '#0F1A19', text: '#E8F3F0', secondary: '#9DB8B2',
    border: '#1F3A36', accent: '#6FD3B5', accentSoft: '#163731', onAccent: '#04201A',
    banner: '#0F2D2A', onBanner: '#E8F3F0', inactiveIcon: '#4B625E', controlBorder: '#607E76',
  },
  light: {
    background: '#E4F1EE', surface: '#FFFFFF', text: '#12302F', secondary: '#4E6563',
    border: '#C9E3DC', accent: '#0F6F78', accentSoft: '#CDEBE4', onAccent: '#FFFFFF',
    banner: '#0F6F78', onBanner: '#FFFFFF', inactiveIcon: '#4E6563', controlBorder: '#61847A',
  },
};

const statusPalettes = {
  dark: {
    neutral: { foreground: '#C0D3CE', background: '#202C28', node: '#7E9890' },
    inferred: { foreground: '#CCB9E8', background: '#2B2338', node: '#A18ABD' },
    warning: { foreground: '#F58FA6', background: '#2A141B', node: '#F58FA6', cardBackground: '#2A141B' },
    conflict: { foreground: '#FFA3B5', background: '#3A1A22', node: '#F58FA6', cardBackground: '#3A1A22' },
  },
  light: {
    neutral: { foreground: '#3F4B4A', background: '#E6ECEB', node: '#647673' },
    inferred: { foreground: '#5F4B80', background: '#F0EAF8', node: '#7B659B' },
    warning: { foreground: '#B4234A', background: '#FDEBEF', node: '#B4234A', cardBackground: '#FFF5F7' },
    conflict: { foreground: '#8F1D2C', background: '#F9DDE2', node: '#B4234A', cardBackground: '#FFF0F3' },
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
    inferred: tones.inferred,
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
      outline: colors.controlBorder, outlineVariant: colors.border,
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
