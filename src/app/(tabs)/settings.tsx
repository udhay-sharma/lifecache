import { Image } from 'expo-image';
import { useIsFocused } from 'expo-router';
import { CalendarDays, ChevronRight, Clock, Images } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, Dialog, Portal, SegmentedButtons, Snackbar } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppMotion } from '@/app-motion';
import { PrivacyIntro } from '@/components/privacy-intro';
import { selection, warning } from '@/haptics';
import { Screen, ScreenBanner, tabBarBorderWidth, tabSlotHeight, useStyles } from '@/components/lifecache-ui';
import { useSession } from '@/reconstruction/session';
import { fontSize, space, touchTarget } from '@/theme';
import { useAppTheme, type ThemeMode } from '@/theme-context';

const appearanceOptions = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
] satisfies { value: ThemeMode; label: string }[];

const appearanceHelp = {
  system: "System follows your phone's setting.",
  light: 'Light appearance is always used.',
  dark: 'Dark appearance is always used.',
} satisfies Record<ThemeMode, string>;

const sourceRows = [
  { icon: CalendarDays, label: 'Calendar entries for the day you pick' },
  { icon: Images, label: 'Photos you select' },
  { icon: Clock, label: 'Photo time and location, when available' },
];

export default function SettingsScreen() {
  const styles = useStyles();
  const { beginTimelinePresentation, reduceMotion } = useAppMotion();
  const { colors, mode, paperTheme, setMode } = useAppTheme();
  const appearanceTheme = useMemo(() => ({
    ...paperTheme,
    colors: { ...paperTheme.colors, secondaryContainer: colors.accent, onSecondaryContainer: colors.onAccent },
  }), [colors, paperTheme]);
  const { dispatch } = useSession();
  const { bottom } = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const [confirming, setConfirming] = useState(false);
  const [showPrivacyIntro, setShowPrivacyIntro] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [message, setMessage] = useState('');

  async function clearLocalData() {
    void warning();
    beginTimelinePresentation();
    setConfirming(false);
    setClearing(true);
    dispatch({ type: 'reset' });

    // The native caches contain image previews owned by the app.
    const cacheResults = Platform.OS === 'web' ? [] : await Promise.allSettled([
      Image.clearMemoryCache(),
      Image.clearDiskCache(),
    ]);
    const cleared = cacheResults.every((result) => result.status === 'fulfilled' && result.value);
    setMessage(cleared ? 'Local data cleared' : 'Reconstruction cleared. Some cached previews could not be cleared.');
    setClearing(false);
  }

  return (
    <Screen tab>
      <ScreenBanner title="Settings" />
      <View style={[styles.card, settingsStyles.appearanceCard]}>
        <Text accessibilityRole="header" style={[styles.heading, settingsStyles.heading]}>Appearance</Text>
        <ScrollView horizontal contentContainerStyle={settingsStyles.segmentContainer}>
          <SegmentedButtons<ThemeMode>
            theme={appearanceTheme}
            style={settingsStyles.segments}
            value={mode}
            onValueChange={(nextMode) => {
              if (nextMode !== mode) void selection();
              setMode(nextMode);
            }}
            buttons={appearanceOptions.map((option) => ({
              ...option,
              accessibilityLabel: option.label + ' appearance',
              uncheckedColor: colors.secondary,
              labelStyle: settingsStyles.segmentLabel,
              labelMaxFontSizeMultiplier: 1.2,
              style: settingsStyles.segment,
            }))}
          />
        </ScrollView>
        <Text style={styles.secondary}>{appearanceHelp[mode]}</Text>
      </View>
      <View style={styles.card}>
        <Text accessibilityRole="header" style={[styles.heading, settingsStyles.heading]}>What LifeCache reads</Text>
        {sourceRows.map(({ icon: Icon, label }) => (
          <View key={label} style={settingsStyles.row}>
            <Icon size={20} color={colors.accent} accessible={false} />
            <Text style={[styles.secondary, settingsStyles.rowText]}>{label}</Text>
          </View>
        ))}
      </View>
      <View style={styles.card}>
        <Text accessibilityRole="header" style={[styles.heading, settingsStyles.heading]}>Your privacy</Text>
        <Text style={styles.secondary}>Everything is processed on this phone. Nothing is uploaded, and no internet is needed.</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="View privacy intro"
          onPress={() => setShowPrivacyIntro(true)}
          style={({ pressed }) => [styles.cardTop, styles.buttonContent, pressed && styles.pressed]}>
          <Text style={[styles.cardTitle, styles.fill]}>View privacy intro</Text>
          <ChevronRight size={20} color={colors.secondary} accessible={false} />
        </Pressable>
      </View>
      <View style={styles.card}>
        <Text accessibilityRole="header" style={[styles.heading, settingsStyles.heading]}>Local data</Text>
        <Button mode="outlined" accessibilityLabel="Delete local data" contentStyle={styles.buttonContent}
          disabled={clearing} onPress={() => setConfirming(true)}>
          Delete local data
        </Button>
      </View>
      {showPrivacyIntro && (
        <Modal visible animationType={reduceMotion ? 'none' : 'fade'} onRequestClose={() => setShowPrivacyIntro(false)}>
          <PrivacyIntro onDismiss={() => setShowPrivacyIntro(false)} />
        </Modal>
      )}
      <Portal>
        <Dialog visible={confirming} onDismiss={() => setConfirming(false)}>
          <Dialog.Title>Delete local data?</Dialog.Title>
          <Dialog.ScrollArea>
            <ScrollView contentContainerStyle={settingsStyles.dialogContent}>
              <Text style={styles.secondary}>
                This clears your current reconstruction, selected sources, and place labels. Your original photos and calendar entries stay on your phone.
              </Text>
            </ScrollView>
          </Dialog.ScrollArea>
          <Dialog.Actions style={settingsStyles.dialogActions}>
            <Button accessibilityLabel="Cancel deleting local data" contentStyle={styles.buttonContent}
              onPress={() => setConfirming(false)}>Cancel</Button>
            <Button accessibilityLabel="Confirm delete local data" contentStyle={styles.buttonContent}
              onPress={() => void clearLocalData()}>Delete</Button>
          </Dialog.Actions>
        </Dialog>
        <Snackbar visible={isFocused && message !== ''} onDismiss={() => setMessage('')}
          wrapperStyle={{ marginBottom: bottom + tabSlotHeight + tabBarBorderWidth }}>
          {message}
        </Snackbar>
      </Portal>
    </Screen>
  );
}

const settingsStyles = StyleSheet.create({
  appearanceCard: { paddingHorizontal: space.sm },
  heading: { fontWeight: '600' },
  segmentContainer: { flexGrow: 1 },
  segments: { flex: 1 },
  segment: { minHeight: touchTarget, minWidth: 84 },
  segmentLabel: { fontSize: fontSize.caption, lineHeight: 30 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  rowText: { flex: 1 },
  dialogContent: { paddingVertical: space.lg },
  dialogActions: { flexWrap: 'wrap' },
});
