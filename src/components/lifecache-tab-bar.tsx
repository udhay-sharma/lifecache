import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { House, Plus, Route, Settings } from 'lucide-react-native';
import { useMemo, Fragment } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAppTheme } from '@/theme-context';

import { tabBarBorderWidth, tabSlotHeight } from '@/components/lifecache-ui';
import { useNewReconstruction } from '@/hooks/use-new-reconstruction';
import { fontSize, space } from '@/theme';

const icons = { index: House, timeline: Route, settings: Settings };
const iconSize = 24;
const labelScaleLimit = 1.2;

export function LifeCacheTabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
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
        const color = selected ? colors.accent : colors.secondary;
        const badge = route.name === 'timeline' && typeof tabBarBadge === 'number' && tabBarBadge > 0
          ? tabBarBadge : undefined;

        return (
          <Fragment key={route.key}>
            <Pressable accessibilityRole="tab" accessibilityState={{ selected }}
              accessibilityLabel={badge ? `${title}, ${badge} flagged ${badge === 1 ? 'item' : 'items'}` : title}
              style={styles.slot}
              onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
              onPress={() => {
                const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!selected && !event.defaultPrevented) navigateToTab(route.key);
              }}>
              <View style={styles.icon}>
                <Icon size={iconSize} color={color} />
                {badge !== undefined && (
                  <Text maxFontSizeMultiplier={labelScaleLimit} style={styles.badge}>{badge}</Text>
                )}
              </View>
              <Text numberOfLines={1} maxFontSizeMultiplier={labelScaleLimit} style={[styles.label, { color }]}>
                {title}
              </Text>
            </Pressable>
            {route.name === 'index' && (
              <Pressable accessibilityRole="button" accessibilityLabel="New reconstruction"
                accessibilityState={{ selected: false }} onPress={start} style={styles.slot}>
                <Plus size={iconSize} color={colors.secondary} />
                <Text numberOfLines={1} maxFontSizeMultiplier={labelScaleLimit} style={styles.label}>New</Text>
              </Pressable>
            )}
          </Fragment>
        );
      })}
    </View>
  );
}

const staticStyles = StyleSheet.create({
  slot: {
    flex: 1, minHeight: tabSlotHeight, gap: space.xs,
    alignItems: 'center', justifyContent: 'center',
  },
  icon: { width: iconSize, height: iconSize },
});

function useTabBarStyles() {
  const { colors, status } = useAppTheme();
  return useMemo(() => ({
    ...staticStyles,
    ...StyleSheet.create({
      bar: {
        position: 'absolute', bottom: 0, left: 0, right: 0, flexDirection: 'row',
        backgroundColor: colors.surface, borderTopWidth: tabBarBorderWidth, borderColor: colors.border,
        borderTopLeftRadius: 20, borderTopRightRadius: 20,
      },
      label: { maxWidth: '100%', color: colors.secondary, fontSize: fontSize.caption },
      badge: {
        position: 'absolute', top: -space.xs, left: '75%', minWidth: 18,
        paddingHorizontal: space.xs, borderRadius: 12, overflow: 'hidden', textAlign: 'center',
        color: status.warning.foreground, backgroundColor: status.warning.background, fontSize: fontSize.caption,
      },
    }),
  }), [colors, status]);
}
