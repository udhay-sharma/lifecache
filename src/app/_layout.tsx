import { isRunningInExpoGo } from 'expo';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider as NavigationThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import { Platform, View } from 'react-native';
import { PaperProvider } from 'react-native-paper';

import { AppMotionProvider, useAppMotion } from '@/app-motion';
import { PrivacyIntro } from '@/components/privacy-intro';
import { hasSeenPrivacyIntro, markPrivacyIntroSeen } from '@/privacy-intro-preference';
import { SessionProvider } from '@/reconstruction/session';
import { cardRadius, space } from '@/theme';
import { ThemeProvider, useAppTheme } from '@/theme-context';

if (Platform.OS !== 'web' && !isRunningInExpoGo()) {
  SplashScreen.setOptions({ duration: 0, fade: false });
  void SplashScreen.preventAutoHideAsync().catch(() => {});
}

export default function RootLayout() {
  useEffect(() => {
    if (__DEV__ && Platform.OS !== 'web') {
      // The developer overlay exists only in clients that include Expo's dev menu.
      void import('expo-dev-client')
        .then(({ setToolsButtonVisible }) => setToolsButtonVisible(false))
        .catch(() => {});
    }
  }, []);

  return (
    <ThemeProvider>
      <AppMotionProvider>
        <ThemedApp />
      </AppMotionProvider>
    </ThemeProvider>
  );
}

function ThemedApp() {
  const { reduceMotion } = useAppMotion();
  const { colors, paperTheme, isDark } = useAppTheme();
  const [introState, setIntroState] = useState<'checking' | 'first-launch' | 'complete'>('checking');

  useEffect(() => {
    let active = true;
    void hasSeenPrivacyIntro().catch(() => false).then((seen) => {
      if (active) setIntroState(seen ? 'complete' : 'first-launch');
    });
    return () => { active = false; };
  }, []);

  async function finishIntro() {
    await markPrivacyIntroSeen().catch(() => {});
    setIntroState('complete');
  }
  const navigationTheme = useMemo(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        background: colors.background,
        card: colors.background,
        text: colors.text,
        border: colors.border,
        primary: colors.accent,
        notification: paperTheme.colors.error,
      },
    };
  }, [colors, isDark, paperTheme]);

  return (
    <NavigationThemeProvider value={navigationTheme}>
      <PaperProvider theme={paperTheme}>
        <SessionProvider>
          <StatusBar style={isDark ? 'light' : 'dark'} />
          {introState === 'checking' ? (
            <View style={{ flex: 1, backgroundColor: colors.background }} />
          ) : (
            <View style={{ flex: 1 }} onLayout={SplashScreen.hide}>
              {introState === 'first-launch' ? (
                <PrivacyIntro onDismiss={() => void finishIntro()} />
              ) : (
                <Stack
                  screenOptions={{
                    animation: reduceMotion ? 'none' : 'default',
                    headerShadowVisible: false,
                    headerStyle: { backgroundColor: colors.background },
                    headerTintColor: colors.text,
                    contentStyle: { backgroundColor: colors.background },
                  }}
                >
                  <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                  <Stack.Screen name="new-reconstruction" options={{ title: 'New reconstruction', animation: reduceMotion ? 'none' : 'slide_from_right', animationDuration: 250 }} />
                  <Stack.Screen
                    name="item-details"
                    options={{
                      title: 'Item details',
                      presentation: 'formSheet',
                      sheetAllowedDetents: [0.5, 1],
                      sheetCornerRadius: cardRadius + space.sm,
                      sheetGrabberVisible: true,
                      headerStyle: { backgroundColor: colors.surface },
                      contentStyle: { backgroundColor: colors.surface },
                    }}
                  />
                </Stack>
              )}
            </View>
          )}
        </SessionProvider>
      </PaperProvider>
    </NavigationThemeProvider>
  );
}
