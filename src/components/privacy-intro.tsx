import { Lock } from 'lucide-react-native';
import { useRef } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAppMotion } from '@/app-motion';
import { useStyles } from '@/components/lifecache-ui';
import { light } from '@/haptics';
import { cardRadius, space } from '@/theme';
import { useAppTheme } from '@/theme-context';

export function PrivacyIntro({ onDismiss }: { onDismiss: () => void }) {
  const { colors } = useAppTheme();
  const { reduceMotion } = useAppMotion();
  const styles = useStyles();
  const dismissed = useRef(false);

  function dismiss(gettingStarted: boolean) {
    if (dismissed.current) return;
    dismissed.current = true;
    if (gettingStarted && !reduceMotion) void light();
    onDismiss();
  }

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={[styles.page, styles.fillHeight, introStyles.page]}>
        <View style={[introStyles.banner, { backgroundColor: colors.banner }]}>
          <Lock size={28} color={colors.onBanner} accessible={false} />
          <Text accessibilityRole="header" style={[styles.hero, { color: colors.onBanner }]}>
            Everything stays on this phone
          </Text>
          <Text style={[styles.secondary, { color: colors.onBanner }]}>
            Everything is processed on this device. Nothing is uploaded, and no internet is needed.
          </Text>
        </View>
        <View style={styles.card}>
          <Text accessibilityRole="header" style={styles.heading}>What LifeCache reads</Text>
          <Text style={styles.secondary}>
            Calendar entries for the day you pick, photos you select, and photo time and location when available.
          </Text>
        </View>
        <View style={styles.card}>
          <Text accessibilityRole="header" style={styles.heading}>You stay in control</Text>
          <Text style={styles.secondary}>
            You choose the day and the photos. You can delete local data any time in Settings.
          </Text>
        </View>
        <View style={introStyles.actions}>
          <Button mode="contained" accessibilityLabel="Get started" contentStyle={styles.buttonContent}
            onPress={() => dismiss(true)}>
            Get started
          </Button>
          <Button accessibilityLabel="Skip" contentStyle={styles.buttonContent} onPress={() => dismiss(false)}>
            Skip
          </Button>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const introStyles = StyleSheet.create({
  page: { justifyContent: 'center' },
  banner: { borderRadius: cardRadius + space.xs, padding: space.lg, gap: space.sm },
  actions: { gap: space.xs },
});
