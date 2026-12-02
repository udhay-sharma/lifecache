import { useState } from 'react';
import { CalendarDays, Camera } from 'lucide-react-native';
import { Text } from 'react-native';
import { Button } from 'react-native-paper';

import { Banner, Screen, SourceCard, styles } from '@/components/lifecache-ui';
import { DayPicker } from '@/components/day-picker';
import { useSession } from '@/reconstruction/session';

export default function NewReconstructionScreen() {
  const { state, dispatch } = useSession();
  const [message, setMessage] = useState('');
  const calendarCount = state.records.filter(({ kind }) => kind === 'calendar').length;
  const photoCount = state.records.length - calendarCount;

  return (
    <Screen>
      <Text style={styles.secondary}>Day</Text>
      <DayPicker value={state.day} onChange={(day) => dispatch({ type: 'selectDay', day })} />
      <Text style={styles.secondary}>Sources</Text>
      <SourceCard
        title="Calendar"
        description={calendarCount === 1 ? '1 entry added' : calendarCount > 1 ? calendarCount + ' entries added' : 'No entries added'}
        icon={CalendarDays}
        onPress={() => setMessage('Calendar import is not available in this build.')}
      />
      <SourceCard
        title="Photos"
        description={photoCount > 0 ? photoCount + ' selected' : 'No photos selected'}
        icon={Camera}
        onPress={() => setMessage('Photo import is not available in this build.')}
      />
      {message ? <Banner>{message}</Banner> : null}
      <Button
        mode="contained"
        style={styles.button}
        contentStyle={styles.buttonContent}
        onPress={() => setMessage('Add a calendar entry or photo to build your timeline.')}>
        Build timeline
      </Button>
    </Screen>
  );
}
