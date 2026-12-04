import { Image } from 'expo-image';
import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { Conflict } from '@/reconstruction/conflicts';
import type { SourceRecord } from '@/reconstruction/records';
import { cardRadius, colors, fontSize, space, status, touchTarget } from '@/theme';

export function Screen({ children, home = false, preservePosition = false }: { children: ReactNode; home?: boolean; preservePosition?: boolean }) {
  return (
    <SafeAreaView style={styles.screen} edges={home ? ['top', 'bottom'] : ['bottom']}>
      <ScrollView maintainVisibleContentPosition={preservePosition ? { minIndexForVisible: 0 } : undefined} contentContainerStyle={styles.page}>{children}</ScrollView>
    </SafeAreaView>
  );
}

export function Badge({ children, tone = 'neutral' }: { children: string; tone?: keyof typeof status }) {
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
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      {content}
    </Pressable>
  );
}

export function Banner({ children }: { children: string }) {
  return <Text accessibilityLiveRegion="polite" style={styles.banner}>{children}</Text>;
}

export function TimelineRow({
  record,
  time,
  association,
  excluded,
  flags,
  reason,
  onPress,
}: {
  record: SourceRecord;
  time: string;
  association?: string;
  excluded?: boolean;
  flags?: readonly Conflict[];
  reason: string;
  onPress: () => void;
}) {
  const scheduled = record.kind === 'calendar';
  const tone = scheduled || excluded ? 'neutral' : 'evidence';
  const labels = [...new Set(flags?.map((flag) => flag.label))];
  const nodeTone = labels.includes('Possible evidence conflict') ? 'conflict' : labels.length ? 'warning' : tone;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.card, styles.cardTop, pressed && styles.pressed]}>
      <View style={[styles.node, {
        borderColor: status[nodeTone].node,
        backgroundColor: excluded || (scheduled && !labels.length) ? colors.surface : status[nodeTone].node,
        borderStyle: excluded ? 'dashed' : 'solid',
      }]} />
      <View style={styles.fill}>
        <Text style={styles.secondary}>{time}</Text>
        <Text style={styles.cardTitle}>{record.title}</Text>
        <Text style={styles.secondary}>
          {scheduled ? 'Calendar entry' : 'Photo'}{association ? ' · ' + association : ''}
        </Text>
        <Text style={styles.secondary}>{reason}</Text>
        <Badge tone={tone}>{excluded ? 'Excluded' : scheduled ? 'Scheduled' : 'Evidence'}</Badge>
        {labels.map((label) => (
          <Badge key={label} tone={label === 'Possible evidence conflict' ? 'conflict' : 'warning'}>{label}</Badge>
        ))}
      </View>
      {record.kind === 'photo' && record.image && <Image source={record.image} style={styles.thumbnail} />}
      <ChevronRight size={20} color={colors.secondary} />
    </Pressable>
  );
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  page: { padding: space.xl, gap: space.lg, width: '100%', maxWidth: 560, alignSelf: 'center' },
  hero: { fontSize: fontSize.hero, fontWeight: '500', color: colors.text },
  heading: { fontSize: fontSize.title, fontWeight: '500', color: colors.text },
  secondary: { fontSize: fontSize.secondary, color: colors.secondary, lineHeight: 21 },
  heroGroup: { gap: space.sm, marginVertical: space.lg },
  timelineSection: { gap: space.sm },
  fill: { flex: 1, gap: space.xs },
  card: {
    minHeight: touchTarget,
    padding: space.lg,
    gap: space.md,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: cardRadius,
  },
  cardTop: { flexDirection: 'row', gap: space.md, alignItems: 'center' },
  cardTitle: { fontSize: fontSize.body, fontWeight: '500', color: colors.text },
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
  banner: {
    backgroundColor: status.neutral.background,
    color: status.neutral.foreground,
    padding: space.md,
    borderRadius: cardRadius,
    fontSize: fontSize.secondary,
  },
  button: { borderRadius: cardRadius },
  buttonContent: { minHeight: touchTarget },
  node: { width: 12, height: 12, borderRadius: 6, borderWidth: 2 },
  thumbnail: { width: 52, height: 52, borderRadius: space.sm },
  largeImage: { width: '100%', aspectRatio: 16 / 10, borderRadius: cardRadius },
});
