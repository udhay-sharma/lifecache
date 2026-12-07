import { useFocusEffect, useNavigation } from 'expo-router';
import type { BottomTabNavigationProp } from 'expo-router/js-tabs';
import { useCallback, useMemo, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';

import { useAppMotion } from '@/app-motion';
import { light } from '@/haptics';
import { cardRadius, fontSize, space } from '@/theme';
import { useAppTheme } from '@/theme-context';

const day = {
  calendar: [
    { start: 9.17, end: 10.5, conflict: false },
    { start: 11.67, end: 15, conflict: false },
    { start: 18, end: 18.8, conflict: true },
  ],
  photos: [
    { hour: 9.2, conflict: false },
    { hour: 9.9, conflict: false },
    { hour: 13, conflict: false },
    { hour: 18.3, conflict: true },
  ],
};

const center = 88;
const calendarRadius = 62;
const photoRadius = 44;
const calendarWidth = 12;
const photoWidth = 8;
const radiansPerHour = (2 * Math.PI) / 24;
const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedGroup = Animated.createAnimatedComponent(G);

function pointAt(radius: number, hour: number) {
  const angle = hour * radiansPerHour;
  return {
    x: center + radius * Math.sin(angle),
    y: center - radius * Math.cos(angle),
  };
}

function arc(kind: 'calendar' | 'photo', start: number, end: number, conflict: boolean) {
  const radius = kind === 'calendar' ? calendarRadius : photoRadius;
  const from = pointAt(radius, start);
  const to = pointAt(radius, end);
  const hours = end - start;
  const largeArc = hours > 12 ? 1 : 0;

  return {
    key: kind + '-' + start,
    path: `M ${from.x} ${from.y} A ${radius} ${radius} 0 ${largeArc} 1 ${to.x} ${to.y}`,
    length: radius * hours * radiansPerHour,
    width: kind === 'calendar' ? calendarWidth : photoWidth,
    conflict,
  };
}

const calendarArcs = day.calendar.map(({ start, end, conflict }) => arc('calendar', start, end, conflict));
const photoDots = day.photos.map(({ hour, conflict }) => arc('photo', hour - 0.002, hour + 0.002, conflict));
const conflictArcs = calendarArcs.filter(({ conflict }) => conflict);
const strokes = [...calendarArcs.filter(({ conflict }) => !conflict), ...photoDots, ...conflictArcs];
const tickPoints = [0, 6, 12, 18].map((hour) => pointAt(77, hour));
const glowPoints = day.calendar.filter(({ conflict }) => conflict)
  .map(({ start, end }) => pointAt((calendarRadius + photoRadius) / 2, (start + end) / 2));
const finalProgress = strokes.length + 1;
const conflictLabel = conflictArcs.length === 1 ? 'conflict' : 'conflicts';
let hasPlayedSinceLaunch = false;

export function DayRingHero() {
  const navigation = useNavigation<BottomTabNavigationProp<{ index: undefined }>>();
  const { colors, status, isDark } = useAppTheme();
  const { reduceMotion } = useAppMotion();
  const [progress] = useState(() => new Animated.Value(reduceMotion ? finalProgress : 0));
  const [complete, setComplete] = useState(reduceMotion);
  const styles = useMemo(() => StyleSheet.create({
    banner: { backgroundColor: colors.accent },
    decoration: { backgroundColor: colors.onAccent },
    ink: { color: colors.onAccent },
    legendMark: { backgroundColor: colors.onAccent },
  }), [colors]);

  useFocusEffect(useCallback(() => {
    let runId = 0;
    let animation: Animated.CompositeAnimation | undefined;

    function showFinal() {
      runId += 1;
      animation?.stop();
      progress.setValue(finalProgress);
      setComplete(true);
    }

    async function play() {
      const currentRun = ++runId;
      animation?.stop();
      const reduced = await AccessibilityInfo.isReduceMotionEnabled().catch(() => true);
      if (currentRun !== runId) return;
      if (reduced) {
        showFinal();
        return;
      }

      const firstPlay = !hasPlayedSinceLaunch;
      hasPlayedSinceLaunch = true;
      progress.setValue(0);
      setComplete(false);
      animation = Animated.timing(progress, {
        toValue: strokes.length,
        duration: firstPlay ? 1000 : 550,
        easing: Easing.linear,
        useNativeDriver: false,
        isInteraction: false,
      });
      animation.start(({ finished }) => {
        if (!finished || currentRun !== runId) return;
        if (firstPlay) void light();
        animation = Animated.timing(progress, {
          toValue: finalProgress,
          duration: firstPlay ? 200 : 150,
          useNativeDriver: false,
          isInteraction: false,
        });
        animation.start(({ finished: glowFinished }) => {
          if (glowFinished && currentRun === runId) showFinal();
        });
      });
    }

    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
      if (enabled) showFinal();
    });
    const unsubscribePress = navigation.addListener('tabPress', () => {
      if (navigation.isFocused()) void play();
    });
    void play();

    return () => {
      unsubscribePress();
      subscription?.remove();
      showFinal();
    };
  }, [navigation, progress]));

  const glowOpacity = useMemo(() => progress.interpolate({
    inputRange: [strokes.length, finalProgress],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  }), [progress]);
  const animatedStrokes = useMemo(() => strokes.map(({ length }, index) => ({
    offset: progress.interpolate({
      inputRange: [index, index + 1],
      outputRange: [length, 0],
      extrapolate: 'clamp',
    }),
    opacity: progress.interpolate({
      inputRange: [index, index + 0.05],
      outputRange: [0, 1],
      extrapolate: 'clamp',
    }),
  })), [progress]);

  // The conflict background token contrasts with the accent in both palettes.
  const conflictColor = status.conflict.background;
  const glowColor = isDark ? status.conflict.node : conflictColor;

  return (
    <View
      accessible
      accessibilityLabel={`24 hour day ring, ${conflictArcs.length} ${conflictLabel}`}
      style={[staticStyles.banner, styles.banner]}>
      <View pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <View style={[staticStyles.topCircle, styles.decoration]} />
        <View style={[staticStyles.bottomCircle, styles.decoration]} />
        <View style={staticStyles.ring}>
          <Svg width="100%" height="100%" viewBox="0 0 176 176">
            {tickPoints.map(({ x, y }, index) => (
              <Circle key={index} cx={x} cy={y} r={2} fill={colors.onAccent} opacity={0.44} />
            ))}
            <AnimatedGroup opacity={complete ? 1 : glowOpacity}>
              {glowPoints.map(({ x, y }, index) => (
                <G key={index}>
                  <Circle cx={x} cy={y} r={24} fill={glowColor} opacity={0.15} />
                  <Circle cx={x} cy={y} r={17} fill={glowColor} opacity={0.23} />
                </G>
              ))}
            </AnimatedGroup>
            <Circle cx={center} cy={center} r={calendarRadius} fill="none" stroke={colors.onAccent}
              strokeWidth={calendarWidth} opacity={0.15} />
            <Circle cx={center} cy={center} r={photoRadius} fill="none" stroke={colors.onAccent}
              strokeWidth={photoWidth} opacity={0.15} />
            {strokes.map(({ key, path, width, length, conflict }, index) => {
              const stroke = conflict ? conflictColor : colors.onAccent;
              const props = { d: path, fill: 'none', stroke, strokeWidth: width, strokeLinecap: 'round' as const };
              return complete ? <Path key={key} {...props} /> : (
                <AnimatedPath key={key} {...props} strokeDasharray={[length, length]}
                  strokeDashoffset={animatedStrokes[index].offset} opacity={animatedStrokes[index].opacity} />
              );
            })}
          </Svg>
          <View style={[StyleSheet.absoluteFill, staticStyles.count]}>
            <Text style={[staticStyles.number, styles.ink]} maxFontSizeMultiplier={1.2}>{conflictArcs.length}</Text>
            <Text style={[staticStyles.caption, styles.ink]} maxFontSizeMultiplier={1.2}>{conflictLabel}</Text>
          </View>
        </View>
        <View style={staticStyles.legend}>
          <View style={staticStyles.legendItem}>
            <View style={[staticStyles.legendBar, styles.legendMark]} />
            <Text style={[staticStyles.caption, styles.ink]} maxFontSizeMultiplier={1.3}>calendar</Text>
          </View>
          <View style={staticStyles.legendItem}>
            <View style={[staticStyles.legendDot, styles.legendMark]} />
            <Text style={[staticStyles.caption, styles.ink]} maxFontSizeMultiplier={1.3}>photos</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const staticStyles = StyleSheet.create({
  banner: { height: 200, borderRadius: cardRadius * 2, overflow: 'hidden' },
  topCircle: { position: 'absolute', right: -26, top: -68, width: 166, height: 166, borderRadius: 83, opacity: 0.07 },
  bottomCircle: { position: 'absolute', left: -39, bottom: -57, width: 128, height: 128, borderRadius: 64, opacity: 0.06 },
  ring: { width: center * 2, height: center * 2, alignSelf: 'center' },
  count: { alignItems: 'center', justifyContent: 'center' },
  number: { fontSize: fontSize.hero, fontWeight: '600' },
  caption: { fontSize: fontSize.caption },
  legend: { flexDirection: 'row', gap: space.md, paddingHorizontal: space.lg },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  legendBar: { width: 15, height: 4, borderRadius: 2 },
  legendDot: { width: 5, height: 5, borderRadius: 3 },
});
