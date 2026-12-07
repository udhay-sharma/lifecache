import { Text, View } from 'react-native';
import { Button } from 'react-native-paper';

import { Banner, useStyles } from './lifecache-ui';
import type { SourceRecord } from '@/reconstruction/records';

export function ReconstructionChange({ record, excluded, changes, onRestore }: {
  record: SourceRecord;
  excluded: boolean;
  changes: readonly string[];
  onRestore?: () => void;
}) {
  const styles = useStyles();
  const source = record.kind === 'photo' ? 'photo' : 'calendar entry';
  return (
    <View accessibilityLiveRegion="polite" style={styles.card}>
      <Banner>{excluded ? 'Rebuilt without ' + record.title : 'Restored ' + record.title}</Banner>
      <Text style={styles.cardTitle}>What changed?</Text>
      {changes.length ? changes.map((line, index) => <Text key={index} style={styles.secondary}>{line}</Text>)
        : <Text style={styles.secondary}>{'The ' + source + (excluded ? ' was excluded.' : ' was included again.')}</Text>}
      {excluded && onRestore && <Button onPress={onRestore}>Restore</Button>}
    </View>
  );
}
