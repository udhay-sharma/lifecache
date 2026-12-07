import { Text, View } from 'react-native';
import { Button } from 'react-native-paper';

import { displayChange, displayTitle } from './display-text';
import { Banner, useStyles } from './lifecache-ui';
import type { SourceRecord } from '@/reconstruction/records';

export function ReconstructionChange({ record, excluded, changes, records, onRestore }: {
  record: SourceRecord;
  excluded: boolean;
  changes: readonly string[];
  records: readonly SourceRecord[];
  onRestore?: () => void;
}) {
  const styles = useStyles();
  const source = record.kind === 'photo' ? 'photo' : 'calendar entry';
  return (
    <View accessibilityLiveRegion="polite" style={styles.card}>
      <Banner>{excluded ? 'Rebuilt without ' + displayTitle(record) : 'Restored ' + displayTitle(record)}</Banner>
      <Text style={styles.cardTitle}>What changed?</Text>
      {changes.length ? changes.map((line, index) => <Text key={index} style={styles.secondary}>{displayChange(line, records)}</Text>)
        : <Text style={styles.secondary}>{'The ' + source + (excluded ? ' was excluded.' : ' was included again.')}</Text>}
      {excluded && onRestore && <Button contentStyle={styles.buttonContent} onPress={onRestore}>Restore</Button>}
    </View>
  );
}
