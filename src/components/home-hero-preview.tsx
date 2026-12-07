import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Badge, TimelineNode, useStyles } from './lifecache-ui';
import { cardRadius, fontSize, space } from '@/theme';
import { useAppTheme } from '@/theme-context';

const stops = [
  { title: 'Cafe', time: '9:10 am', note: 'photo + calendar', kind: 'evidence' },
  { title: 'Office', time: '11:40 am', note: 'matches calendar', kind: 'scheduled' },
  { title: 'Park or gym?', time: '6:30 pm', note: 'sources disagree', kind: 'conflict' },
] as const;

export function HomeHeroPreview() {
  const styles = useStyles();
  const previewStyles = usePreviewStyles();

  return (
    <View style={[styles.card, layout.preview]}>
      {stops.map(({ title, time, note, kind }, index) => (
        <View key={title} style={layout.stop}>
          <View style={layout.rail} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <TimelineNode kind={kind} />
            {index < stops.length - 1 && <View style={previewStyles.connector} />}
          </View>
          <View style={[layout.row, previewStyles.row, kind === 'conflict' && previewStyles.conflict]}>
            <View style={layout.copy}>
              <View style={layout.line}>
                <Text style={[styles.cardTitle, layout.title]}>{title}</Text>
                <Text style={[styles.secondary, layout.caption]}>{time}</Text>
              </View>
              <View style={layout.line}>
                <Text style={[styles.secondary, layout.caption]}>{note}</Text>
                {kind === 'conflict' && <Badge tone="conflict">conflict</Badge>}
              </View>
            </View>
            <View style={previewStyles.thumbnail} accessible={false} />
          </View>
        </View>
      ))}
    </View>
  );
}

const nodeSize = 26;
const rowPadding = space.xs;
const stopGap = space.xs;

const layout = StyleSheet.create({
  preview: { gap: stopGap, padding: space.sm },
  stop: { flexDirection: 'row', gap: space.sm },
  rail: { width: nodeSize, paddingTop: rowPadding + 1 },
  row: {
    flex: 1, flexDirection: 'row', gap: space.sm, alignItems: 'center',
    padding: rowPadding, paddingHorizontal: space.sm, borderWidth: 1, borderRadius: cardRadius,
  },
  copy: { flex: 1 },
  line: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space.sm },
  title: { flexShrink: 1 },
  caption: { fontSize: fontSize.caption, lineHeight: 16, flexShrink: 1 },
});

function usePreviewStyles() {
  const { colors, status } = useAppTheme();
  return useMemo(() => StyleSheet.create({
    row: { borderColor: colors.surface },
    connector: {
      position: 'absolute', top: rowPadding + 1 + nodeSize, bottom: -stopGap - rowPadding - 1,
      left: nodeSize / 2, width: StyleSheet.hairlineWidth, backgroundColor: status.neutral.node,
    },
    conflict: { borderColor: status.conflict.node },
    thumbnail: {
      width: space.xxl, height: space.xxl, borderRadius: space.xs,
      backgroundColor: colors.accentSoft,
    },
  }), [colors, status]);
}
