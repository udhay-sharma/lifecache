import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { House, Plus, Route, Settings } from 'lucide-react-native';
import { useMemo, Fragment } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { ReduceMotion, withSequence, withSpring } from 'react-native-reanimated';

import { useAppMotion } from '@/app-motion';
import { useAppTheme } from '@/theme-context';

import { PressableScale } from '@/components/pressable-scale';
import { tabBarBorderWidth, tabSlotHeight } from '@/components/lifecache-ui';
import { useNewReconstruction } from '@/hooks/use-new-reconstruction';
import { cardRadius, fontSize, space } from '@/theme';

const icons = { index: House, timeline: Route, settings: Settings };
const iconSize = 24;
const labelScaleLimit = 1.2;

function activeIconEntrance() {
  'worklet';
  // A duration-based spring runs for 1.5 times its perceptual duration.
  const spring = { duration: 105, dampingRatio: 0.8, reduceMotion: ReduceMotion.Never };
  return {
    initialValues: { transform: [{ scale: 1 }] },
    animations: { transform: [{ scale: withSequence(withSpring(1.1, spring), withSpring(1, spring)) }] },
  };
}

function badgeEntrance() {
  'worklet';
  return {
    initialValues: { transform: [{ scale: 0.6 }] },
    animations: { transform: [{ scale: withSpring(1, { duration: 180, dampingRatio: 0.8, reduceMotion: ReduceMotion.Never }) }] },
  };
}

export function LifeCacheTabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const { reduceMotion } = useAppMotion();
  const { colors } = useAppTheme();
  const styles = useTabBarStyles();
  const start = useNewReconstruction();

  return (
    <View style={[styles.bar, {
      paddingBottom: insets.bottom, paddingLeft: insets.left, paddingRight: insets.right,
    }]}>
      {state.routes.map((route, index) => {
        const Icon = icons[route.name as keyof typeof icons];
        const { title = route.name, tabBarBadge } = descriptors[route.key].options;
        const selected = state.index === index;
        const color = selected ? colors.onAccent : colors.inactiveIcon;
        const badge = route.name === 'timeline' && typeof tabBarBadge === 'number' && tabBarBadge > 0
          ? tabBarBadge : undefined;

        return (
          <Fragment key={route.key}>
            <PressableScale accessibilityRole="tab" accessibilityState={{ selected }}
              accessibilityLabel={badge ? `${title}, ${badge} flagged ${badge === 1 ? 'item' : 'items'}` : title}
              containerStyle={staticStyles.slotContainer} style={styles.slot}
              onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
              onPress={() => {
                const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!selected && !event.defaultPrevented) navigateToTab(route.key);
              }}>
              <View style={styles.icon}>
                {selected && <View pointerEvents="none" style={styles.selectedFill} />}
                <Animated.View key={selected ? 'active' : 'inactive'} entering={selected && !reduceMotion ? activeIconEntrance : undefined}>
                  <Icon size={iconSize} color={color} />
                </Animated.View>
                {badge !== undefined && (
                  <Animated.Text entering={reduceMotion ? undefined : badgeEntrance}
                    maxFontSizeMultiplier={labelScaleLimit} style={styles.badge}>{badge}</Animated.Text>
                )}
              </View>
              <Text numberOfLines={1} maxFontSizeMultiplier={labelScaleLimit} style={styles.label}>
                {title}
              </Text>
            </PressableScale>
            {route.name === 'index' && (
              <PressableScale accessibilityRole="button" accessibilityLabel="New reconstruction"
                accessibilityState={{ selected: false }} onPress={start} containerStyle={staticStyles.slotContainer} style={styles.slot}>
                <Plus size={iconSize} color={colors.inactiveIcon} />
                <Text numberOfLines={1} maxFontSizeMultiplier={labelScaleLimit} style={styles.label}>New</Text>
              </PressableScale>
            )}
          </Fragment>
        );
      })}
    </View>
  );
}

const staticStyles = StyleSheet.create({
  slotContainer: { flex: 1 },
  slot: {
    minHeight: tabSlotHeight, gap: space.xs,
    alignItems: 'center', justifyContent: 'center',
  },
  icon: { width: iconSize, height: iconSize },
});

function useTabBarStyles() {
  const { colors, status, isDark } = useAppTheme();
  return useMemo(() => ({
    ...staticStyles,
    ...StyleSheet.create({
      bar: {
        position: 'absolute', bottom: 0, left: 0, right: 0, flexDirection: 'row',
        backgroundColor: isDark ? colors.background : colors.surface, borderTopWidth: tabBarBorderWidth, borderColor: colors.border,
        borderTopLeftRadius: 20, borderTopRightRadius: 20,
      },
      selectedFill: {
        position: 'absolute', top: -2, right: -space.sm, bottom: -2, left: -space.sm,
        borderRadius: cardRadius, backgroundColor: colors.accent,
      },
      label: { maxWidth: '100%', color: colors.secondary, fontSize: fontSize.caption },
      badge: {
        position: 'absolute', top: -space.xs, left: '75%', minWidth: 18,
        paddingHorizontal: space.xs, borderRadius: 12, overflow: 'hidden', textAlign: 'center',
        color: status.warning.foreground, backgroundColor: status.warning.background, fontSize: fontSize.caption,
      },
    }),
  }), [colors, status, isDark]);
}
