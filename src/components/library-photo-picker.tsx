import { Image } from 'expo-image';
import { Check } from 'lucide-react-native';
import { useMemo, useRef, useState } from 'react';
import { FlatList, Linking, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { ActivityIndicator, Button } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppTheme } from '@/theme-context';

import { Banner, useStyles } from '@/components/lifecache-ui';
import { formatDay } from '@/reconstruction/dates';
import { listLibraryPhotos, readPhotoSelection, type LibraryPhoto } from '@/reconstruction/photo-source';
import type { PhotoRecord } from '@/reconstruction/records';
import { space } from '@/theme';

type PhotoSelection = ReadonlyMap<string, LibraryPhoto | PhotoRecord>;
type Scope = 'day' | 'recent';

export function LibraryPhotoPicker({
  day,
  selected,
  onCancel,
  onConfirm,
}: {
  day: Date;
  selected: readonly PhotoRecord[];
  onCancel: () => void;
  onConfirm: (photos: PhotoRecord[], elapsedMs?: number) => void;
}) {
  const { colors } = useAppTheme();
  const pickerStyles = usePickerStyles();
  const styles = useStyles();
  const [scope, setScope] = useState<Scope>('day');
  const [assets, setAssets] = useState<LibraryPhoto[]>([]);
  const [next, setNext] = useState<string>();
  const [draft, setDraft] = useState<PhotoSelection>(() => new Map(selected.map((photo) => [photo.sourceRef, photo])));
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState('');
  const [readable, setReadable] = useState<PhotoRecord[]>([]);
  const [readFailed, setReadFailed] = useState(false);
  const [offerSettings, setOfferSettings] = useState(false);
  const active = useRef(false);
  const closed = useRef(false);

  function cancel() {
    closed.current = true;
    onCancel();
  }

  async function browse(mode: Scope, after?: string) {
    if (active.current) return;
    active.current = true;
    setReadable([]);
    setReadFailed(false);
    setScope(mode);
    setLoading(true);
    setError('');
    setOfferSettings(false);
    if (!after) {
      setAssets([]);
      setNext(undefined);
    }

    try {
      const result = await listLibraryPhotos(mode === 'day' ? day : undefined, after, false);
      if (closed.current) return;
      if (result.status !== 'ready') {
        setError('Allow photo access to browse your library.');
        setOfferSettings(result.status === 'denied' && !result.canAskAgain);
        return;
      }
      setAssets((current) => after
        ? [...new Map([...current, ...result.assets].map((asset) => [asset.id, asset])).values()]
        : result.assets);
      setNext(result.next);
    } catch {
      if (!closed.current) setError('Could not open your photos. Tap Retry to try again.');
    } finally {
      active.current = false;
      if (!closed.current) setLoading(false);
    }
  }

  function toggle(asset: LibraryPhoto) {
    resetReadError();
    setDraft((current) => {
      const changed = new Map(current);
      if (changed.has(asset.id)) changed.delete(asset.id);
      else changed.set(asset.id, asset);
      return changed;
    });
  }

  function resetReadError() {
    if (readFailed) setError('');
    setReadFailed(false);
    setReadable([]);
  }

  function finish(photos: PhotoRecord[], elapsedMs?: number) {
    closed.current = true;
    onConfirm(photos, elapsedMs);
  }

  async function confirm() {
    if (active.current) return;
    active.current = true;
    setImporting(true);
    setError('');
    try {
      const start = performance.now();
      const { photos, failed } = await readPhotoSelection([...draft.values()]);
      if (closed.current) return;
      if (failed === 0) {
        finish(photos, performance.now() - start);
      } else {
        setReadable(photos);
        setReadFailed(true);
        setError(photos.length ? 'Some photos could not be read. Retry or keep the available photos.'
          : 'Could not read the selected photos. Retry or choose different photos.');
      }
    } catch {
      if (!closed.current) setError('Could not read a selected photo. Check photo access and try again.');
    } finally {
      active.current = false;
      if (!closed.current) setImporting(false);
    }
  }

  return (
    <Modal visible onShow={() => void browse('day')} onRequestClose={cancel}>
      <SafeAreaView style={[styles.screen, pickerStyles.content]}>
        <View style={pickerStyles.header}>
          <View style={styles.fill}>
            <Text accessibilityRole="header" style={styles.heading}>Choose photos</Text>
            <Text style={styles.secondary}>{scope === 'day' ? formatDay(day) : 'Recent photos'}</Text>
          </View>
          <Button onPress={cancel}>Cancel</Button>
        </View>
        <Button disabled={loading || importing} onPress={() => void browse(scope === 'day' ? 'recent' : 'day')}>
          {scope === 'day' ? 'Browse recent photos' : 'Back to selected day'}
        </Button>
        {error ? (
          <View style={pickerStyles.actions}>
            <Banner>{error}</Banner>
            {offerSettings && <Button onPress={() => void Linking.openSettings().catch(() => {
              setError('Open LifeCache permissions in Android Settings.');
            })}>Open Settings</Button>}
            <Button disabled={loading || importing} onPress={() => void (readFailed ? confirm() : browse(scope))}>Retry</Button>
            {readFailed && readable.length > 0 && <Button disabled={importing} onPress={() => finish(readable)}>Use available photos ({readable.length})</Button>}
          </View>
        ) : null}
        <FlatList
          data={assets}
          keyExtractor={(asset) => asset.id}
          extraData={{ draft, importing }}
          contentContainerStyle={pickerStyles.list}
          renderItem={({ item }) => {
            const checked = draft.has(item.id);
            return (
              <Pressable
                accessibilityRole="checkbox"
                accessibilityLabel={item.filename}
                accessibilityState={{ checked, disabled: importing }}
                disabled={importing}
                onPress={() => toggle(item)}
                style={[styles.card, styles.cardTop, checked && pickerStyles.selected]}>
                <Image source={{ uri: item.uri }} style={styles.thumbnail} />
                <Text style={[styles.cardTitle, styles.fill, checked && pickerStyles.selectedLabel]}>{item.filename}</Text>
                {checked && <Check color={colors.onAccent} size={22} />}
              </Pressable>
            );
          }}
          ListEmptyComponent={loading || error ? undefined : (
            <Text style={styles.secondary}>{scope === 'day' ? 'No photos found for this day.' : 'No recent photos found.'}</Text>
          )}
          ListFooterComponent={loading
            ? <ActivityIndicator accessibilityLabel="Loading photos" />
            : next ? <Button disabled={importing} onPress={() => void browse(scope, next)}>Load more photos</Button> : undefined}
        />
        <View style={pickerStyles.header}>
          <Text accessibilityLiveRegion="polite" style={styles.secondary}>{draft.size} selected</Text>
          {draft.size > 0 && (
            <Button disabled={importing} onPress={() => { resetReadError(); setDraft(new Map()); }}>Clear</Button>
          )}
          <Button
            mode="contained"
            loading={importing}
            disabled={loading || importing}
            onPress={() => void confirm()}>
            Use selection
          </Button>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const staticStyles = StyleSheet.create({
  content: { paddingHorizontal: space.lg },
  header: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm, paddingVertical: space.sm },
  list: { gap: space.sm, paddingVertical: space.sm },
  actions: { gap: space.xs },
});

function usePickerStyles() {
  const { colors } = useAppTheme();
  return useMemo(() => ({
    ...staticStyles,
    ...StyleSheet.create({
      selected: { borderColor: colors.accent, backgroundColor: colors.accent },
      selectedLabel: { color: colors.onAccent },
    }),
  }), [colors]);
}
