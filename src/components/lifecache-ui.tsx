import { Image } from 'expo-image';
import { Calendar, ChevronRight, EyeOff, Image as ImageIcon, Route, TriangleAlert, type LucideIcon } from 'lucide-react-native';
import { useMemo, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { ReduceMotion, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppTheme } from '@/theme-context';

import Svg, { Circle, Line } from 'react-native-svg';

import { PressableScale } from './pressable-scale';
import { displayLabel, displayTitle, plainReason } from './display-text';

import type { Conflict } from '@/reconstruction/conflicts';
import type { SourceRecord } from '@/reconstruction/records';
import { cardRadius, fontSize, space, touchTarget, type StatusTone } from '@/theme';

export const tabSlotHeight = 56;
export const tabBarBorderWidth = 1;

export function Screen({ children, tab = false, fillHeight = false, sheet = false, preservePosition = false, contentStyle }: { children: ReactNode; tab?: boolean; fillHeight?: boolean; sheet?: boolean; preservePosition?: boolean; contentStyle?: StyleProp<ViewStyle> }) {
  const styles = useStyles();
  return (
    <SafeAreaView style={[styles.screen, sheet && styles.sheet]} edges={tab ? ['top', 'bottom'] : ['bottom']}>
      {sheet && Platform.OS === 'android' && (
        <View accessible={false} importantForAccessibility="no" pointerEvents="none" style={styles.sheetHandle} />
      )}
      <ScrollView maintainVisibleContentPosition={preservePosition ? { minIndexForVisible: 0 } : undefined} contentContainerStyle={[styles.page, tab && styles.tabPage, fillHeight && styles.fillHeight, contentStyle]}>{children}</ScrollView>
    </SafeAreaView>
  );
}

export function Badge({ children, tone = 'neutral' }: { children: string; tone?: StatusTone }) {
  const styles = useStyles();
  const { status } = useAppTheme();
  const { background, foreground } = status[tone];
  return <Text style={[styles.badge, { color: foreground, backgroundColor: background }]}>{children}</Text>;
}

type SourceCardProps = {
  title: string;
  description: string;
  icon: LucideIcon;
  onPress?: () => void;
  children?: ReactNode;
};

export function SourceCard({ title, description, icon: Icon, onPress, children }: SourceCardProps) {
  const styles = useStyles();
  const { colors } = useAppTheme();
  const content = (
    <>
      <View style={styles.cardTop}>
        <Icon size={22} color={colors.text} />
        <View style={styles.fill}>
          <Text style={styles.cardTitle}>{title}</Text>
          <Text style={styles.secondary}>{description}</Text>
        </View>
        {onPress && <ChevronRight size={20} color={colors.secondary} />}
      </View>
      {children}
    </>
  );

  if (!onPress) return <View style={styles.card}>{content}</View>;
  return (
    <PressableScale
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      {content}
    </PressableScale>
  );
}

export function ScreenBanner({ title, children }: { title: string; children?: ReactNode }) {
  const styles = useStyles();
  return (
    <View style={styles.screenBanner}>
      <Text accessibilityRole="header" style={[styles.hero, styles.screenBannerTitle]}>{title}</Text>
      {children}
    </View>
  );
}

export function Banner({ children }: { children: string }) {
  const styles = useStyles();
  return <Text accessibilityLiveRegion="polite" style={styles.banner}>{children}</Text>;
}

const pathIcons = {
  scheduled: Calendar, evidence: ImageIcon, inferred: Route,
  warning: TriangleAlert, conflict: TriangleAlert, excluded: EyeOff,
};

type PathKind = keyof typeof pathIcons;

export function PathChip({ children, tone = 'neutral', dimmed = false }: {
  children: string; tone?: StatusTone; dimmed?: boolean;
}) {
  const styles = useStyles();
  const { colors, status } = useAppTheme();
  const ink = status[tone];
  return (
    <Text style={[styles.badge, styles.pathChip, {
      color: dimmed ? colors.secondary : ink.foreground,
      borderColor: ink.node,
      backgroundColor: tone === 'neutral' ? colors.background : ink.background,
    }]}>{children}</Text>
  );
}

export function TimelineNode({ kind }: { kind: PathKind }) {
  const styles = useStyles();
  const { colors, status } = useAppTheme();
  const Icon = pathIcons[kind];
  const tone = status[kind === 'excluded' || kind === 'scheduled' || kind === 'inferred' ? 'neutral' : kind];
  const flagged = kind === 'warning' || kind === 'conflict';
  const solid = flagged || kind === 'evidence';
  const dashed = kind === 'inferred' || kind === 'excluded';
  const iconColor = solid ? (flagged ? tone.background : colors.onAccent) : tone.foreground;

  return (
    <View style={styles.node}>
      <Svg width={26} height={26} style={StyleSheet.absoluteFill} accessible={false}>
        <Circle cx={13} cy={13} r={12} stroke={tone.node} strokeWidth={1.5}
          fill={solid ? tone.node : colors.background} strokeDasharray={dashed ? '4 3' : undefined} />
      </Svg>
      <Icon size={15} color={iconColor} accessible={false} />
    </View>
  );
}

export function OutlineAction({ label, onPress }: { label: string; onPress: () => void }) {
  const styles = useStyles();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      style={({ pressed }) => [styles.outlineAction, pressed && styles.pressed]}>
      <Text style={[styles.cardTitle, styles.centerText]}>{label}</Text>
    </Pressable>
  );
}

function fadeRowHighlight() {
  'worklet';
  return {
    initialValues: { opacity: 1 },
    animations: { opacity: withTiming(0, { duration: 300, reduceMotion: ReduceMotion.Never }) },
  };
}

function RowHighlight({ animate }: { animate: boolean }) {
  const { status } = useAppTheme();
  const style = [StyleSheet.absoluteFill, {
    backgroundColor: status.evidence.background, borderRadius: cardRadius,
  }];

  if (!animate) return <View pointerEvents="none" style={style} />;
  return <Animated.View pointerEvents="none" entering={fadeRowHighlight} style={style} />;
}

type RowHighlightKind = 'exclude' | 'restore' | 'static';

export function PathRow({ kind, onPress, children, thumbnail, highlight }: {
  kind: PathKind; onPress: () => void; children: ReactNode; thumbnail?: ReactNode; highlight?: RowHighlightKind;
}) {
  const styles = useStyles();
  const { status } = useAppTheme();
  const flaggedTone = kind === 'warning' || kind === 'conflict' ? status[kind] : undefined;
  const dashed = kind === 'inferred' || kind === 'excluded';

  return (
    <PressableScale nativeFeedback accessibilityRole="button" onPress={onPress}
      style={({ pressed }) => [styles.pathRow, pressed && styles.pressed]}>
      <View style={styles.rail}>
        <View style={styles.connector}>
          <Svg width="100%" height="100%" accessible={false}>
            <Line x1={1} x2={1} y1={0} y2="100%" stroke={status.neutral.node}
              strokeWidth={1} strokeDasharray={dashed ? '3 4' : undefined} />
          </Svg>
        </View>
        <TimelineNode kind={kind} />
      </View>
      <View style={[styles.pathBody, flaggedTone && {
        backgroundColor: flaggedTone.cardBackground, borderColor: flaggedTone.node, borderWidth: 1,
        padding: space.md, borderRadius: cardRadius,
      }]}>
        {highlight && <RowHighlight key={highlight} animate={highlight !== 'static'} />}
        <View style={styles.fill}>{children}</View>
        {thumbnail}
      </View>
    </PressableScale>
  );
}

export function TimelineRow({
  record,
  time,
  association,
  excluded,
  flags,
  highlight,
  reason,
  onPress,
}: {
  record: SourceRecord;
  time: string;
  association?: string;
  excluded?: boolean;
  flags?: readonly Conflict[];
  highlight?: RowHighlightKind;
  reason: string;
  onPress: () => void;
}) {
  const styles = useStyles();
  const scheduled = record.kind === 'calendar';
  const labels = [...new Set(flags?.map((flag) => flag.label))];
  const counterparts = new Map<string, string>();
  for (const flag of flags ?? []) {
    for (const source of flag.sources) {
      if (source.id !== record.id) counterparts.set(source.id, displayTitle(source));
    }
  }
  let kind: PathKind = scheduled ? 'scheduled' : 'evidence';
  if (excluded) kind = 'excluded';
  else if (labels.includes('Possible evidence conflict')) kind = 'conflict';
  else if (labels.length) kind = 'warning';

  return (
    <PathRow kind={kind} onPress={onPress} highlight={highlight} thumbnail={
      record.kind === 'photo' && record.image && <Image source={record.image} style={styles.thumbnail} />
    }>
      <Text style={styles.secondary}>{time}</Text>
      <Text style={[styles.cardTitle, excluded && styles.dimmed]}>{displayTitle(record)}</Text>
      <Text style={styles.secondary}>{plainReason(reason)}</Text>
      <Text style={styles.secondary}>
        {scheduled ? 'Calendar entry' : 'Photo'}{association ? ' · ' + association : ''}
      </Text>
      <View style={styles.pathTags}>
        <PathChip tone={scheduled || excluded ? 'neutral' : 'evidence'} dimmed={excluded}>
          {displayLabel(excluded ? 'Excluded' : scheduled ? 'Scheduled' : 'Evidence')}
        </PathChip>
        {labels.map((label) => (
          <PathChip key={label} tone={label === 'Possible evidence conflict' ? 'conflict' : 'warning'}>{displayLabel(label)}</PathChip>
        ))}
      </View>
      {counterparts.size > 0 && (
        <Text style={styles.secondary}>Conflicts with: {[...counterparts.values()].join(', ')}</Text>
      )}
    </PathRow>
  );
}

const staticStyles = StyleSheet.create({
  page: { padding: space.xl, gap: space.lg, width: '100%', maxWidth: 560, alignSelf: 'center' },
  fillHeight: { flexGrow: 1 },
  tabPage: { paddingBottom: tabSlotHeight + tabBarBorderWidth + space.sm },
  heroGroup: { gap: space.sm, marginVertical: space.lg },
  timelineSection: { gap: space.sm },
  fill: { flex: 1, gap: space.xs },
  cardTop: { flexDirection: 'row', gap: space.md, alignItems: 'center' },
  pressed: { opacity: 0.68 },
  badge: {
    overflow: 'hidden',
    borderRadius: 100,
    alignSelf: 'flex-start',
    paddingVertical: space.xs,
    paddingHorizontal: space.sm,
    fontSize: fontSize.caption,
    fontWeight: '500',
  },
  button: { borderRadius: cardRadius },
  centerText: { textAlign: 'center' },
  buttonContent: { minHeight: touchTarget },
  pathRow: { flexDirection: 'row', gap: space.md, minHeight: touchTarget },
  rail: { width: 26 },
  connector: { position: 'absolute', top: 26, bottom: -space.sm, left: 12, width: 2 },
  node: { width: 26, height: 26, alignItems: 'center', justifyContent: 'center' },
  pathBody: { flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: space.sm, paddingBottom: space.sm },
  pathTags: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  pathChip: { borderWidth: 1, maxWidth: '100%', flexShrink: 1 },
  thumbnail: { width: 52, height: 52, borderRadius: space.sm },
  largeImage: { width: '100%', aspectRatio: 16 / 10, borderRadius: cardRadius },
});

export function useStyles() {
  const { colors, status } = useAppTheme();
  return useMemo(() => ({
    ...staticStyles,
    ...StyleSheet.create({
      screen: { flex: 1, backgroundColor: colors.background },
      sheet: { backgroundColor: colors.surface },
      sheetHandle: {
        alignSelf: 'center', marginTop: space.sm, width: space.xxl, height: space.xs,
        borderRadius: space.xs, backgroundColor: colors.controlBorder,
      },
      hero: { fontSize: fontSize.hero, fontWeight: '500', color: colors.text },
      heading: { fontSize: fontSize.title, fontWeight: '500', color: colors.text },
      secondary: { fontSize: fontSize.secondary, color: colors.secondary, lineHeight: 21 },
      card: {
        minHeight: touchTarget,
        padding: space.lg,
        gap: space.md,
        backgroundColor: colors.surface,
        borderColor: colors.border,
        borderWidth: 1,
        borderRadius: cardRadius,
      },
      outlineAction: {
        borderColor: colors.controlBorder, borderWidth: 1, borderRadius: 999,
        minHeight: touchTarget, justifyContent: 'center', alignItems: 'center',
        paddingHorizontal: space.lg, paddingVertical: space.sm,
      },
      cardTitle: { fontSize: fontSize.body, fontWeight: '500', color: colors.text },
      screenBanner: {
        backgroundColor: colors.banner, borderRadius: cardRadius + space.xs, padding: space.lg, gap: space.sm,
      },
      screenBannerTitle: { color: colors.onBanner, fontWeight: '600' },
      banner: {
        backgroundColor: status.neutral.background,
        color: status.neutral.foreground,
        padding: space.md,
        borderRadius: cardRadius,
        fontSize: fontSize.secondary,
      },
      dimmed: { color: colors.secondary },
    }),
  }), [colors, status]);
}
