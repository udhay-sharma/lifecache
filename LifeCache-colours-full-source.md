### app.json

~~~~json
{
  "expo": {
    "name": "LifeCache",
    "slug": "lifecache",
    "version": "1.0.0",
    "orientation": "portrait",
    "icon": "./assets/images/icon.png",
    "scheme": "lifecache",
    "userInterfaceStyle": "automatic",
    "ios": {
      "icon": "./assets/expo.icon"
    },
    "android": {
      "package": "com.udhay.lifecache",
      "adaptiveIcon": {
        "backgroundColor": "#DDF0F1",
        "foregroundImage": "./assets/images/android-icon-foreground.png",
        "backgroundImage": "./assets/images/android-icon-background.png",
        "monochromeImage": "./assets/images/android-icon-monochrome.png"
      },
      "predictiveBackGestureEnabled": false,
      "permissions": [
        "android.permission.READ_EXTERNAL_STORAGE",
        "android.permission.WRITE_EXTERNAL_STORAGE",
        "android.permission.READ_MEDIA_VISUAL_USER_SELECTED",
        "android.permission.ACCESS_MEDIA_LOCATION",
        "android.permission.READ_MEDIA_IMAGES"
      ]
    },
    "web": {
      "output": "server",
      "favicon": "./assets/images/favicon.png"
    },
    "plugins": [
      "expo-router",
      [
        "expo-image-picker",
        {
          "microphonePermission": false
        }
      ],
      [
        "expo-media-library",
        {
          "isAccessMediaLocationEnabled": true,
          "granularPermissions": [
            "photo"
          ]
        }
      ],
      [
        "expo-splash-screen",
        {
          "backgroundColor": "#0F6F78",
          "dark": { "backgroundColor": "#09090A" },
          "image": "./assets/images/splash-icon.png",
          "imageWidth": 76
        }
      ],
      "expo-image",
      "@react-native-community/datetimepicker"
    ],
    "experiments": {
      "typedRoutes": true,
      "reactCompiler": true
    },
    "extra": {
      "router": {
        "asyncRoutes": {
          "web": true
        }
      },
      "eas": {
        "projectId": "2bc91b5c-03ef-4e5a-a086-772a8f6cffe8"
      }
    },
    "owner": "udhay_sharma"
  }
}
~~~~

### src/app/_layout.tsx

~~~~tsx
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { PaperProvider } from "react-native-paper";

import { SessionProvider } from "@/reconstruction/session";
import { colors, paperTheme } from "@/theme";

export default function RootLayout() {
  return (
    <PaperProvider theme={paperTheme}>
      <SessionProvider>
        <StatusBar style={paperTheme.dark ? "light" : "dark"} />
        <Stack
          screenOptions={{
            headerShadowVisible: false,
            headerStyle: { backgroundColor: colors.background },
            headerTintColor: colors.text,
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen
            name="new-reconstruction"
            options={{ title: "New reconstruction" }}
          />
          <Stack.Screen name="timeline" options={{ title: "Timeline" }} />
          <Stack.Screen
            name="item-details"
            options={{
              title: "Item details",
              presentation: "formSheet",
              sheetAllowedDetents: [0.5, 1],
            }}
          />
        </Stack>
      </SessionProvider>
    </PaperProvider>
  );
}
~~~~

### src/components/animated-icon.module.css

~~~~css
.expoLogoBackground {
  border-radius: 40px;
  width: 128px;
  height: 128px;
}
~~~~

### src/components/animated-icon.tsx

~~~~tsx
import { Image } from 'expo-image';
import * as SplashScreen from 'expo-splash-screen';
import { useState } from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import Animated, { Easing, Keyframe } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { colors } from '@/theme';

const INITIAL_SCALE_FACTOR = Dimensions.get('screen').height / 90;
const DURATION = 600;

export function AnimatedSplashOverlay() {
  const [animate, setAnimate] = useState(false);
  const [visible, setVisible] = useState(true);

  if (!visible) return null;

  const splashKeyframe = new Keyframe({
    0: {
      transform: [{ scale: 1 }],
      opacity: 1,
    },
    20: {
      opacity: 1,
    },
    70: {
      opacity: 0,
      easing: Easing.elastic(0.7),
    },
    100: {
      opacity: 0,
      transform: [{ scale: 1 }],
      easing: Easing.elastic(0.7),
    },
  });

  const image = <Image style={styles.image} source={require('@/assets/images/expo-logo.png')} />;

  return animate ? (
    <Animated.View
      entering={splashKeyframe.duration(DURATION).withCallback((finished) => {
        'worklet';
        if (finished) {
          scheduleOnRN(setVisible, false);
        }
      })}
      style={styles.splashOverlay}>
      {image}
    </Animated.View>
  ) : (
    <View
      onLayout={() => {
        SplashScreen.hideAsync().finally(() => {
          setAnimate(true);
        });
      }}
      style={styles.splashOverlay}>
      {image}
    </View>
  );
}

const keyframe = new Keyframe({
  0: {
    transform: [{ scale: INITIAL_SCALE_FACTOR }],
  },
  100: {
    transform: [{ scale: 1 }],
    easing: Easing.elastic(0.7),
  },
});

const logoKeyframe = new Keyframe({
  0: {
    transform: [{ scale: 1.3 }],
    opacity: 0,
  },
  40: {
    transform: [{ scale: 1.3 }],
    opacity: 0,
    easing: Easing.elastic(0.7),
  },
  100: {
    opacity: 1,
    transform: [{ scale: 1 }],
    easing: Easing.elastic(0.7),
  },
});

const glowKeyframe = new Keyframe({
  0: {
    transform: [{ rotateZ: '0deg' }],
  },
  100: {
    transform: [{ rotateZ: '7200deg' }],
  },
});

export function AnimatedIcon() {
  return (
    <View style={styles.iconContainer}>
      <Animated.View entering={glowKeyframe.duration(60 * 1000 * 4)} style={styles.glow}>
        <Image style={styles.glow} source={require('@/assets/images/logo-glow.png')} />
      </Animated.View>

      <Animated.View entering={keyframe.duration(DURATION)} style={styles.background} />
      <Animated.View style={styles.imageContainer} entering={logoKeyframe.duration(DURATION)}>
        <Image style={styles.image} source={require('@/assets/images/expo-logo.png')} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  imageContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  glow: {
    width: 201,
    height: 201,
    position: 'absolute',
  },
  iconContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    width: 128,
    height: 128,
    zIndex: 100,
  },
  image: {
    width: 76,
    height: 71,
  },
  background: {
    borderRadius: 40,
    experimental_backgroundImage: `linear-gradient(180deg, ${colors.accent}, ${colors.accentSoft})`,
    width: 128,
    height: 128,
    position: 'absolute',
  },
  splashOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
});
~~~~

### src/components/animated-icon.web.tsx

~~~~tsx
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import Animated, { Keyframe, Easing } from 'react-native-reanimated';

import { colors } from '@/theme';
import classes from './animated-icon.module.css';
const DURATION = 300;

export function AnimatedSplashOverlay() {
  return null;
}

const keyframe = new Keyframe({
  0: {
    transform: [{ scale: 0 }],
  },
  60: {
    transform: [{ scale: 1.2 }],
    easing: Easing.elastic(1.2),
  },
  100: {
    transform: [{ scale: 1 }],
    easing: Easing.elastic(1.2),
  },
});

const logoKeyframe = new Keyframe({
  0: {
    opacity: 0,
  },
  60: {
    transform: [{ scale: 1.2 }],
    opacity: 0,
    easing: Easing.elastic(1.2),
  },
  100: {
    transform: [{ scale: 1 }],
    opacity: 1,
    easing: Easing.elastic(1.2),
  },
});

const glowKeyframe = new Keyframe({
  0: {
    transform: [{ rotateZ: '-180deg' }, { scale: 0.8 }],
    opacity: 0,
  },
  [DURATION / 1000]: {
    transform: [{ rotateZ: '0deg' }, { scale: 1 }],
    opacity: 1,
    easing: Easing.elastic(0.7),
  },
  100: {
    transform: [{ rotateZ: '7200deg' }],
  },
});

export function AnimatedIcon() {
  return (
    <View style={styles.iconContainer}>
      <Animated.View entering={glowKeyframe.duration(60 * 1000 * 4)} style={styles.glow}>
        <Image style={styles.glow} source={require('@/assets/images/logo-glow.png')} />
      </Animated.View>

      <Animated.View style={styles.background} entering={keyframe.duration(DURATION)}>
        <div className={classes.expoLogoBackground} style={{ backgroundImage: `linear-gradient(180deg, ${colors.accent}, ${colors.accentSoft})` }} />
      </Animated.View>

      <Animated.View style={styles.imageContainer} entering={logoKeyframe.duration(DURATION)}>
        <Image style={styles.image} source={require('@/assets/images/expo-logo.png')} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    width: '100%',
    zIndex: 1000,
    position: 'absolute',
    top: 128 / 2 + 138,
  },
  imageContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  glow: {
    width: 201,
    height: 201,
    position: 'absolute',
  },
  iconContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    width: 128,
    height: 128,
  },
  image: {
    position: 'absolute',
    width: 76,
    height: 71,
  },
  background: {
    width: 128,
    height: 128,
    position: 'absolute',
  },
});
~~~~

### src/components/themed-text.tsx

~~~~tsx
import { Platform, StyleSheet, Text, type TextProps } from 'react-native';

import { colors } from '@/theme';
import { Fonts, ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ThemedTextProps = TextProps & {
  type?: 'default' | 'title' | 'small' | 'smallBold' | 'subtitle' | 'link' | 'linkPrimary' | 'code';
  themeColor?: ThemeColor;
};

export function ThemedText({ style, type = 'default', themeColor, ...rest }: ThemedTextProps) {
  const theme = useTheme();

  return <Text style={[{ color: theme[themeColor ?? 'text'] }, styles[type], style]} {...rest} />;
}

const styles = StyleSheet.create({
  small: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 500,
  },
  smallBold: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 700,
  },
  default: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 500,
  },
  title: {
    fontSize: 48,
    fontWeight: 600,
    lineHeight: 52,
  },
  subtitle: {
    fontSize: 32,
    lineHeight: 44,
    fontWeight: 600,
  },
  link: {
    lineHeight: 30,
    fontSize: 14,
  },
  linkPrimary: {
    lineHeight: 30,
    fontSize: 14,
    color: colors.accent,
  },
  code: {
    fontFamily: Fonts.mono,
    fontWeight: Platform.select({ android: 700 }) ?? 500,
    fontSize: 12,
  },
});
~~~~

### src/components/web-badge.tsx

~~~~tsx
import { version } from 'expo/package.json';
import { Image } from 'expo-image';
import { StyleSheet } from 'react-native';

import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

import { scheme } from '@/theme';
import { Spacing } from '@/constants/theme';

export function WebBadge() {
  return (
    <ThemedView style={styles.container}>
      <ThemedText type="code" themeColor="textSecondary" style={styles.versionText}>
        v{version}
      </ThemedText>
      <Image
        source={
          scheme === 'dark'
            ? require('@/assets/images/expo-badge-white.png')
            : require('@/assets/images/expo-badge.png')
        }
        style={styles.badgeImage}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.five,
    alignItems: 'center',
    gap: Spacing.two,
  },
  versionText: {
    textAlign: 'center',
  },
  badgeImage: {
    width: 123,
    aspectRatio: 123 / 24,
  },
});
~~~~

### src/constants/theme.ts

~~~~ts
import '@/global.css';

import { Platform } from 'react-native';

import { palettes } from '@/theme';

function templateColors(palette: typeof palettes.light) {
  return {
    text: palette.text,
    background: palette.background,
    backgroundElement: palette.surface,
    backgroundSelected: palette.accentSoft,
    textSecondary: palette.secondary,
  };
}

export const Colors = {
  light: templateColors(palettes.light),
  dark: templateColors(palettes.dark),
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
~~~~

### src/hooks/use-theme.ts

~~~~ts
import { Colors } from '@/constants/theme';
import { scheme } from '@/theme';

export function useTheme() {
  return Colors[scheme];
}
~~~~

### src/theme.ts

~~~~ts
import { Appearance } from 'react-native';
import { MD3DarkTheme, MD3LightTheme } from 'react-native-paper';

const forced = process.env.EXPO_PUBLIC_FORCE_SCHEME;
export const scheme = forced === 'light' || forced === 'dark'
  ? forced
  : Appearance.getColorScheme() === 'dark' ? 'dark' : 'light';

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

export const colors = palettes[scheme];

const tones = {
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
}[scheme];

export const status = {
  neutral: tones.neutral,
  evidence: { foreground: colors.accent, background: colors.accentSoft, node: colors.accent },
  inferred: tones.neutral,
  warning: tones.warning,
  conflict: tones.conflict,
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const fontSize = { caption: 12, secondary: 14, body: 16, title: 20, hero: 28 };
export const cardRadius = 14;
export const touchTarget = 48;

const base = scheme === 'dark' ? MD3DarkTheme : MD3LightTheme;
const inverse = palettes[scheme === 'dark' ? 'light' : 'dark'];

export const paperTheme = {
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
~~~~

