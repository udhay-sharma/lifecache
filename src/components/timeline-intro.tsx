import { ChevronDown, ChevronUp, CircleHelp } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';

import { PathChip, TimelineNode, useStyles } from '@/components/lifecache-ui';
import type { StatusTone } from '@/theme';
import { useAppTheme } from '@/theme-context';

const guide = [
  { kind: 'scheduled', title: 'Plan', description: 'What your calendar says should happen' },
  { kind: 'evidence', title: 'Direct evidence', description: 'A photo that can show when and where you were' },
  { kind: 'inferred', title: 'AI guess', description: 'Something the app deduced between two photos, not proven' },
  { kind: 'conflict', title: 'Conflict', description: 'Two records disagree, such as a plan and a photo' },
  { kind: 'unassigned', title: 'Unassigned', description: 'Fits no calendar entry, so it is kept apart' },
] as const;

function listSentence(parts: string[]) {
  if (parts.length < 2) return parts[0] ?? '';
  if (parts.length === 2) return parts.join(' and ');
  return parts.slice(0, -1).join(', ') + ', and ' + parts[parts.length - 1];
}

export function TimelineSummary({ photos, guesses, conflicts }: { photos: number; guesses: number; conflicts: number }) {
  const styles = useStyles();
  const { colors } = useAppTheme();
  const facts: { text: string; chip: string; tone: StatusTone }[] = [];
  if (photos > 0) facts.push({
    text: photos === 1 ? '1 photo provides direct evidence' : photos + ' photos provide direct evidence',
    chip: photos + ' direct evidence', tone: 'evidence',
  });
  if (guesses > 0) facts.push({
    text: guesses === 1 ? '1 move is an AI-generated inference' : guesses + ' moves are AI-generated inferences',
    chip: guesses === 1 ? '1 AI guess' : guesses + ' AI guesses', tone: 'inferred',
  });
  if (conflicts > 0) facts.push({
    text: conflicts === 1 ? '1 item has a conflict' : conflicts + ' items have conflicts',
    chip: conflicts === 1 ? '1 conflict' : conflicts + ' conflicts', tone: 'conflict',
  });
  if (!facts.length) return null;

  return (
    <View style={styles.timelineSection}>
      <Text style={[styles.secondary, { color: colors.onBanner }]}>{listSentence(facts.map(({ text }) => text)) + '.'}</Text>
      <View style={styles.pathTags}>
        {facts.map(({ tone, chip }) => <PathChip key={tone} tone={tone}>{chip}</PathChip>)}
      </View>
    </View>
  );
}

export function TimelineGuide({ expanded, onToggle }: { expanded: boolean; onToggle: () => void }) {
  const styles = useStyles();
  const { colors } = useAppTheme();
  const Chevron = expanded ? ChevronUp : ChevronDown;

  return (
    <View style={styles.card}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded }} accessibilityLabel="How to read this"
        onPress={onToggle} style={({ pressed }) => [styles.cardTop, styles.buttonContent, pressed && styles.pressed]}>
        <Text style={[styles.cardTitle, styles.fill]}>How to read this</Text>
        <Chevron size={20} color={colors.secondary} accessible={false} />
      </Pressable>
      {expanded && guide.map(({ kind, title, description }) => (
        <View key={kind} style={styles.cardTop}>
          {kind === 'unassigned'
            ? <View style={styles.node}><CircleHelp size={20} color={colors.secondary} accessible={false} /></View>
            : <TimelineNode kind={kind} />}
          <View style={styles.fill}>
            <Text style={styles.cardTitle}>{title}</Text>
            <Text style={styles.secondary}>{description}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

