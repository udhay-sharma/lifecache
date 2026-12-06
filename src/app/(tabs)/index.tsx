import { useRouter } from 'expo-router';
import { CalendarPlus, Images } from 'lucide-react-native';
import { Text, View } from 'react-native';
import { Button, Card } from 'react-native-paper';

import { Badge, Screen, styles } from '@/components/lifecache-ui';
import { useNewReconstruction } from '@/hooks/use-new-reconstruction';
import { loadSampleDay, reconstructionCases } from '@/reconstruction/sample';
import { verificationDay } from '@/reconstruction/verification-day';
import { useSession } from '@/reconstruction/session';
import { colors } from '@/theme';

export default function HomeScreen() {
  const router = useRouter();
  const start = useNewReconstruction();
  const { dispatch } = useSession();

  return (
    <Screen tab>
      <Text style={styles.heading}>LifeCache</Text>
      <View style={styles.heroGroup}>
        <Text accessibilityRole="header" style={styles.hero}>Reconstruct a day</Text>
        <Text style={styles.secondary}>Piece together what happened from your calendar and photos.</Text>
      </View>
      <Button
        mode="contained"
        icon={({ size, color }) => <CalendarPlus size={size} color={color} />}
        style={styles.button}
        contentStyle={styles.buttonContent}
        onPress={start}>
        New reconstruction
      </Button>
      <Card
        mode="outlined"
        style={styles.button}
        accessibilityRole="button"
        accessibilityLabel="Try an example day"
        onPress={() => {
          dispatch({ type: 'start', mode: 'sample', ...loadSampleDay() });
          router.navigate('/timeline');
        }}>
        <Card.Title title="Try an example day" left={({ size }) => <Images size={size} color={colors.accent} />} />
        <Card.Content style={styles.fill}>
          <Text style={styles.secondary}>See how photos and calendar entries can tell the story of a day.</Text>
          <Badge>Sample data</Badge>
        </Card.Content>
      </Card>
      {process.env.EXPO_PUBLIC_VERIFY_MVP === '1' && <Button onPress={() => {
        const records = verificationDay();
        const started = performance.now();
        dispatch({ type: 'start', mode: 'sample', day: loadSampleDay().day, records });
        router.navigate({ pathname: '/timeline', params: { example: 'timing', started: String(started) } });
      }}>Time a 100-photo example</Button>}
      {((__DEV__ && process.env.EXPO_PUBLIC_SOURCE_DIAGNOSTICS === '1') || process.env.EXPO_PUBLIC_VERIFY_MVP === '1') && (
        <Button onPress={() => {
          dispatch({ type: 'start', mode: 'sample', day: loadSampleDay().day,
            records: [...reconstructionCases.calendarOverlap, ...reconstructionCases.contradictoryPhotos, ...reconstructionCases.ambiguousGrouping] });
          router.navigate({ pathname: '/timeline', params: { example: 'conflicts' } });
        }}>Try conflict examples</Button>
      )}
      <Text style={styles.secondary}>Processed on this device</Text>
    </Screen>
  );
}
