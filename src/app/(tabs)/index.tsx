import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Lock, Route } from 'lucide-react-native';
import { useLayoutEffect, useMemo, useSyncExternalStore } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from 'react-native-paper';
import Animated, { FadeInDown, ReduceMotion } from 'react-native-reanimated';

import { homeEntranceClaim, useAppMotion } from '@/app-motion';
import { useAppTheme } from '@/theme-context';

import { PressableScale } from '@/components/pressable-scale';
import { Badge, Screen, useStyles } from '@/components/lifecache-ui';
import { useNewReconstruction } from '@/hooks/use-new-reconstruction';
import { loadSampleDay, reconstructionCases } from '@/reconstruction/sample';
import { verificationDay } from '@/reconstruction/verification-day';
import { useSession } from '@/reconstruction/session';
import { fontSize, space } from '@/theme';

const homeEntrance = [0, 60, 120].map((delay) =>
  FadeInDown.duration(200).delay(delay).reduceMotion(ReduceMotion.Never));

export default function HomeScreen() {
  const { colors } = useAppTheme();
  const homeStyles = useHomeStyles();
  const styles = useStyles();
  const router = useRouter();
  const start = useNewReconstruction();
  const { dispatch } = useSession();
  const { reduceMotion, beginTimelinePresentation } = useAppMotion();
  const hasEntered = useSyncExternalStore(homeEntranceClaim.subscribe, homeEntranceClaim.isClaimed, homeEntranceClaim.isClaimed);
  useLayoutEffect(() => { homeEntranceClaim.claim(); }, []);
  const entering = !hasEntered && !reduceMotion ? homeEntrance : undefined;

  return (
    <Screen tab fillHeight>
      <View style={homeStyles.wordmark}>
        <View style={homeStyles.mark} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          <Route size={18} color={colors.onAccent} />
        </View>
        <Text style={homeStyles.wordmarkText}>LifeCache</Text>
      </View>
      <Animated.View entering={entering?.[0]} style={homeStyles.collage} pointerEvents="none"
        accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Image source={require('../../../assets/sample/station-square.png')} contentFit="cover"
          style={[homeStyles.tile, homeStyles.stationTile]} />
        <Image source={require('../../../assets/sample/market-square.png')} contentFit="cover"
          style={[homeStyles.tile, homeStyles.marketTile]} />
      </Animated.View>
      <Animated.View entering={entering?.[1]} style={homeStyles.intro}>
        <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={homeStyles.headline}>
          {'Reconstruct\n'}<Text style={homeStyles.accent}>a day.</Text>
        </Text>
        <Text style={homeStyles.secondary}>From your calendar and photos, on this phone.</Text>
      </Animated.View>
      <Animated.View entering={entering?.[2]} style={homeStyles.actions}>
        <PressableScale accessibilityRole="button" onPress={start}
          style={({ pressed }) => [homeStyles.pill, homeStyles.primary, pressed && styles.pressed]}>
          <Text style={[homeStyles.buttonLabel, homeStyles.primaryLabel]}>New reconstruction</Text>
        </PressableScale>
        <PressableScale
          style={({ pressed }) => [homeStyles.pill, homeStyles.outlined, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel="Try an example day"
          onPress={() => {
            beginTimelinePresentation();
            dispatch({ type: 'start', mode: 'sample', ...loadSampleDay() });
            router.navigate('/timeline');
          }}>
          <Text style={homeStyles.buttonLabel}>Try an example day</Text>
          <View style={homeStyles.chip}><Badge>Sample data</Badge></View>
        </PressableScale>
        <PressableScale
          style={({ pressed }) => [homeStyles.pill, homeStyles.outlined, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel="More examples: conflicts, sample data"
          onPress={() => {
            beginTimelinePresentation();
            dispatch({ type: 'start', mode: 'sample', day: loadSampleDay().day,
              records: [...reconstructionCases.calendarOverlap, ...reconstructionCases.contradictoryPhotos, ...reconstructionCases.ambiguousGrouping] });
            router.navigate({ pathname: '/timeline', params: { example: 'conflicts' } });
          }}>
          <Text style={homeStyles.buttonLabel}>More examples: conflicts</Text>
          <View style={homeStyles.chip}><Badge>Sample data</Badge></View>
        </PressableScale>
      </Animated.View>
      {process.env.EXPO_PUBLIC_VERIFY_MVP === '1' && <Button onPress={() => {
        const records = verificationDay();
        const started = performance.now();
        beginTimelinePresentation();
        dispatch({ type: 'start', mode: 'sample', day: loadSampleDay().day, records });
        router.navigate({ pathname: '/timeline', params: { example: 'timing', started: String(started) } });
      }}>Time a 100-photo example</Button>}
      <View style={homeStyles.footer}>
        <Lock size={16} color={colors.secondary} accessible={false} />
        <Text style={[homeStyles.secondary, homeStyles.footerText]}>Nothing leaves this device</Text>
      </View>
    </Screen>
  );
}

const staticStyles = StyleSheet.create({
  wordmark: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  collage: { height: 130 },
  stationTile: { top: 14, left: '2%', transform: [{ rotate: '-5deg' }] },
  marketTile: { top: 8, right: '2%', transform: [{ rotate: '4deg' }] },
  intro: { gap: space.sm },
  actions: { gap: space.sm },
  pill: {
    minHeight: 52, borderRadius: 999, paddingVertical: space.md, paddingHorizontal: space.lg,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
  },
  chip: { maxWidth: '45%', flexShrink: 1 },
  footer: {
    marginTop: 'auto', paddingTop: space.sm, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', gap: space.sm,
  },
  footerText: { flexShrink: 1 },
});

function useHomeStyles() {
  const { colors } = useAppTheme();
  return useMemo(() => ({
    ...staticStyles,
    ...StyleSheet.create({
      mark: {
        width: 30, height: 30, borderRadius: space.sm, backgroundColor: colors.accent,
        alignItems: 'center', justifyContent: 'center',
      },
      wordmarkText: { color: colors.text, fontSize: fontSize.title, fontWeight: '600', flexShrink: 1 },
      tile: {
        position: 'absolute', width: '53%', height: 104, borderRadius: 16,
        backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
      },
      headline: { color: colors.text, fontSize: 34, lineHeight: 38, fontWeight: '600' },
      accent: { color: colors.accent },
      secondary: { color: colors.secondary, fontSize: fontSize.secondary },
      primary: { backgroundColor: colors.accent },
      primaryLabel: { color: colors.onAccent, textAlign: 'center' },
      outlined: { borderWidth: 1, borderColor: colors.border, flexWrap: 'wrap', justifyContent: 'space-between', gap: space.sm },
      buttonLabel: { color: colors.text, fontSize: fontSize.body, fontWeight: '600', flexShrink: 1 },
    }),
  }), [colors]);
}
