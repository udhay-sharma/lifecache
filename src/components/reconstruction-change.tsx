import { RefreshCw } from 'lucide-react-native';
import { Text, View } from 'react-native';
import Animated, { FadeInDown, ReduceMotion } from 'react-native-reanimated';

import { displayChange, displayLabel, displayTitle } from './display-text';
import { OutlineAction, useStyles } from './lifecache-ui';
import type { SourceRecord } from '@/reconstruction/records';
import { useAppTheme } from '@/theme-context';

const enter = FadeInDown.duration(250).reduceMotion(ReduceMotion.Never);

export function ReconstructionChange({ record, excluded, excludedCount, changes, records, reduceMotion, onRestore }: {
  record: SourceRecord;
  excluded: boolean;
  excludedCount: number;
  changes: readonly string[];
  records: readonly SourceRecord[];
  reduceMotion: boolean;
  onRestore?: () => void;
}) {
  const styles = useStyles();
  const { colors, status } = useAppTheme();
  const photo = record.kind === 'photo';
  const source = photo ? 'photo' : 'calendar entry';
  const countedSource = excludedCount === 1 ? source : photo ? 'photos' : 'calendar entries';
  const title = excluded
    ? 'Rebuilt without ' + excludedCount + ' ' + countedSource
    : 'Restored ' + displayTitle(record);

  return (
    <Animated.View entering={reduceMotion ? undefined : enter} accessibilityLiveRegion="polite"
      style={[styles.card, { backgroundColor: status.evidence.background }]}>
      <View style={styles.cardTop}>
        <RefreshCw size={20} color={colors.accent} accessible={false} />
        <Text accessibilityRole="header" style={[styles.cardTitle, styles.fill]}>{title}</Text>
      </View>
      {changes.length ? changes.map((line, index) => <Text key={index} style={styles.secondary}>{displayChange(line, records)}</Text>)
        : <Text style={styles.secondary}>{'The ' + source + (excluded ? ' was excluded.' : ' was included again.')}</Text>}
      {excluded && onRestore && (
        <OutlineAction label={displayLabel(photo ? 'Restore photo' : 'Restore calendar entry')} onPress={onRestore} />
      )}
    </Animated.View>
  );
}
