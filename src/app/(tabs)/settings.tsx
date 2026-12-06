import { Text, View } from 'react-native';

import { Screen, styles } from '@/components/lifecache-ui';

export default function SettingsScreen() {
  return (
    <Screen tab>
      <Text accessibilityRole="header" style={styles.hero}>Settings</Text>
      <View style={styles.timelineSection}>
        <Text accessibilityRole="header" style={styles.heading}>What LifeCache reads</Text>
        <Text style={styles.secondary}>• The calendar entries for the day you pick</Text>
        <Text style={styles.secondary}>• The photos you select</Text>
        <Text style={styles.secondary}>• Photo time and location when available</Text>
      </View>
      <Text style={styles.secondary}>Nothing leaves this phone.</Text>
    </Screen>
  );
}
