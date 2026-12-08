import { Check, WifiOff } from 'lucide-react-native';
import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';

import { displayLabel, plainReason } from './display-text';
import { useStyles } from './lifecache-ui';
import { fontSize, space } from '@/theme';
import { useAppTheme } from '@/theme-context';

type Stage = { label: string; state: 'done' | 'active' | 'pending' };

const stages: readonly Stage[] = [
  { label: 'Reading records', state: 'done' },
  { label: 'Aligning times', state: 'done' },
  { label: 'Grouping events', state: 'done' },
  { label: 'Checking differences', state: 'active' },
];
const doneFade = FadeIn.duration(200).reduceMotion(ReduceMotion.Never);

export function TimelineBuilding({ reduceMotion }: { reduceMotion: boolean }) {
  const styles = useStyles();
  const buildingStyles = useBuildingStyles();
  const { colors } = useAppTheme();

  return (
    <View style={buildingStyles.content} accessibilityLiveRegion="polite" accessibilityState={{ busy: true }}>
      <View style={styles.timelineSection}>
        <Text accessibilityRole="header" style={[styles.hero, buildingStyles.headline]}>
          {displayLabel('Building your ')}<Text style={buildingStyles.accent}>{displayLabel('timeline.')}</Text>
        </Text>
        <Text style={styles.secondary}>{plainReason('This takes a few seconds.')}</Text>
      </View>
      <View>
        {stages.map(({ label, state }, index) => {
          const done = state === 'done';
          const nodeStyle = [buildingStyles.node, done ? buildingStyles.done : state === 'active' ? buildingStyles.active : undefined];
          return (
            <View key={label} style={buildingStyles.stage}>
              <View style={buildingStyles.rail} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
                {index < stages.length - 1 && (
                  <View style={[buildingStyles.connector, done && buildingStyles.doneConnector]} />
                )}
                {done && !reduceMotion ? (
                  <Animated.View entering={doneFade} style={nodeStyle}>
                    <Check size={18} color={colors.onAccent} accessible={false} />
                  </Animated.View>
                ) : (
                  <View style={nodeStyle}>
                    {done && <Check size={18} color={colors.onAccent} accessible={false} />}
                  </View>
                )}
              </View>
              <Text accessibilityLabel={displayLabel(label) + ', ' + displayLabel(done ? 'done' : state === 'active' ? 'in progress' : 'pending')}
                style={[styles.cardTitle, buildingStyles.stageLabel, state === 'pending' && buildingStyles.pendingLabel]}>
                {displayLabel(label)}
              </Text>
            </View>
          );
        })}
      </View>
      <View style={buildingStyles.footer}>
        <WifiOff size={18} color={colors.secondary} accessible={false} />
        <Text style={[styles.secondary, buildingStyles.footerText]}>{displayLabel('No internet needed')}</Text>
      </View>
    </View>
  );
}

const nodeSize = 36;
const staticStyles = StyleSheet.create({
  content: { flexGrow: 1, gap: space.xl },
  headline: { fontSize: fontSize.hero + 2, fontWeight: '600' },
  stage: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  rail: { width: nodeSize, alignSelf: 'stretch' },
  stageLabel: { flex: 1, paddingTop: space.sm, paddingBottom: space.lg },
  footer: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: 'auto' },
  footerText: { flexShrink: 1 },
});

function useBuildingStyles() {
  const { colors } = useAppTheme();
  return useMemo(() => ({
    ...staticStyles,
    ...StyleSheet.create({
      accent: { color: colors.accent },
      node: {
        width: nodeSize, height: nodeSize, borderRadius: nodeSize / 2, borderWidth: 2,
        borderColor: colors.controlBorder, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center',
      },
      done: { backgroundColor: colors.accent, borderColor: colors.accent },
      active: { borderColor: colors.accent },
      connector: {
        width: 2, position: 'absolute', top: nodeSize, bottom: 0,
        left: nodeSize / 2 - 1, backgroundColor: colors.border,
      },
      doneConnector: { backgroundColor: colors.accent },
      pendingLabel: { color: colors.secondary },
    }),
  }), [colors]);
}
