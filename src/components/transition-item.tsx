import { useRouter } from 'expo-router';
import { Camera } from 'lucide-react-native';
import { Text } from 'react-native';

import { displayLabel, displayTitle, plainReason } from './display-text';
import { Badge, PathChip, PathRow, Screen, SourceCard, useStyles } from './lifecache-ui';
import { localClock } from '@/reconstruction/calendar-records';
import { recordedClock } from '@/reconstruction/dates';
import type { Transition } from '@/reconstruction/inference';

export function TransitionItem({ gap, sample, details = false }: {
  gap: Transition; sample: boolean; details?: boolean;
}) {
  const styles = useStyles();
  const router = useRouter();
  const inferred = gap.label === 'Inferred';
  const title = inferred ? 'Possible move' : displayLabel(gap.label);
  const bounds = gap.bounds?.map((instant, i) => sample
    ? recordedClock(gap.photos[i].capturedAt) : localClock(new Date(instant))).join('–');
  if (!details) return (
    <PathRow kind="inferred"
      onPress={() => router.push({ pathname: '/item-details', params: { gapId: gap.id, fromTimeline: 'true' } })}>
      {bounds && <Text style={styles.secondary}>{bounds}</Text>}
      {inferred && <Text style={styles.cardTitle}>{title}</Text>}
      <Text style={styles.secondary}>{plainReason(gap.reason)}</Text>
      <PathChip tone={inferred ? 'inferred' : 'neutral'}>{displayLabel(gap.label)}</PathChip>
    </PathRow>
  );
  return (
    <Screen sheet>
      {sample && <Badge>Sample data</Badge>}
      <Text accessibilityRole="header" style={styles.hero}>{title}</Text>
      {inferred && <PathChip tone="inferred">{displayLabel(gap.label)}</PathChip>}
      {bounds && <Text style={styles.heading}>{bounds}</Text>}
      {inferred && <Text style={styles.cardTitle}>Low confidence</Text>}
      <Text style={styles.secondary}>{plainReason(gap.reason)}</Text>
      {process.env.EXPO_PUBLIC_VERIFY_MVP === '1' && gap.modelVersion && <Text style={styles.secondary}>On-device decision tree · v{gap.modelVersion}</Text>}
      {gap.photos.map((photo) => (
        <SourceCard key={photo.id} title={displayTitle(photo)} icon={Camera}
          description={'Original photo · ' + recordedClock(photo.capturedAt)}
          onPress={() => router.push({ pathname: '/item-details', params: { recordId: photo.id, fromTimeline: 'false' } })} />
      ))}
    </Screen>
  );
}
