import { Image } from 'expo-image';
import { useRef, useState } from 'react';
import { Linking, Text, View } from 'react-native';
import { Button } from 'react-native-paper';

import { Banner, useStyles } from '@/components/lifecache-ui';
import { listLibraryPhotos, pickPhotos, readLibraryPhoto, type LibraryPhoto } from '@/reconstruction/photo-source';
import type { PhotoRecord } from '@/reconstruction/records';

function PhotoReading({ title, record }: { title: string; record: PhotoRecord }) {
  const styles = useStyles();
  const gps = record.coordinates;
  return (
    <View style={[styles.card, styles.cardTop]}>
      {record.image && <Image source={record.image} style={styles.thumbnail} accessibilityLabel={record.title} />}
      <View style={styles.fill}>
        <Text style={styles.cardTitle}>{title}</Text>
        <Text style={styles.secondary}>{record.title}</Text>
        <Text style={styles.secondary}>
          {record.capturedAt ? 'Captured ' + record.capturedAt.replace('T', ' · ') : 'Capture time unavailable'}
        </Text>
        <Text style={styles.secondary}>
          {record.sourceOffset ? 'Time zone offset ' + record.sourceOffset : 'Time zone offset unavailable'}
        </Text>
        <Text style={styles.secondary}>
          {gps
            ? 'GPS ' + gps.latitude + ', ' + gps.longitude
            : record.rawCoordinates ? 'GPS unavailable (returned 0,0)' : 'GPS unavailable'}
        </Text>
      </View>
    </View>
  );
}

export function PhotoSourceComparison({ day }: { day: Date }) {
  const styles = useStyles();
  const [expanded, setExpanded] = useState(false);
  const [pickerPhoto, setPickerPhoto] = useState<PhotoRecord>();
  const [libraryPhoto, setLibraryPhoto] = useState<PhotoRecord>();
  const [candidates, setCandidates] = useState<LibraryPhoto[]>([]);
  const [page, setPage] = useState<{ date?: Date; next?: string }>();
  const [message, setMessage] = useState('');
  const [offerSettings, setOfferSettings] = useState(false);
  const [busy, setBusy] = useState(false);
  const active = useRef(false);

  async function run(action: () => Promise<void>) {
    if (active.current) return;
    active.current = true;
    setBusy(true);
    setMessage('');
    setOfferSettings(false);
    try {
      await action();
    } catch {
      setMessage('Could not read the photo. Check access in Android Settings and try again.');
    } finally {
      active.current = false;
      setBusy(false);
    }
  }

  function choosePickerPhoto() {
    void run(async () => {
      const result = await pickPhotos();
      if (!result) return;
      if (result.length !== 1) {
        setMessage('Choose one photo at a time for this comparison.');
        return;
      }
      setPickerPhoto(result[0]);
      setLibraryPhoto(undefined);
      setCandidates([]);
      setPage(undefined);
    });
  }

  function showLibrary(date?: Date, after?: string) {
    void run(async () => {
      const result = await listLibraryPhotos(date, after);
      if (result.status !== 'ready') {
        setCandidates([]);
        setPage(undefined);
        setOfferSettings(result.status === 'limited' || !result.canAskAgain);
        setMessage(result.status === 'limited'
          ? 'For this test, allow access to all photos in Android Settings.'
          : 'Photo access is needed to read originals from the media library.');
        return;
      }
      setCandidates((current) => after ? [...current, ...result.assets] : result.assets);
      setPage({ date, next: result.next });
      if (result.assets.length === 0 && !after) {
        setMessage(date ? 'No library photos for this day. Try recent photos.' : 'No library photos found.');
      }
    });
  }

  function chooseLibraryPhoto(asset: LibraryPhoto) {
    void run(async () => {
      const record = await readLibraryPhoto(asset);
      setLibraryPhoto(record);
      setCandidates([]);
      setPage(undefined);
    });
  }

  if (!expanded) {
    return <Button onPress={() => setExpanded(true)}>Compare photo GPS</Button>;
  }

  return (
    <View style={styles.card}>
      <Text style={styles.heading}>Compare photo GPS</Text>
      <Text style={styles.secondary}>Choose the same original photo through both paths. Results stay on this screen.</Text>
      <Button disabled={busy} onPress={choosePickerPhoto}>Choose with photo picker</Button>
      {pickerPhoto && <PhotoReading title="Photo picker" record={pickerPhoto} />}
      <Button disabled={busy} onPress={() => showLibrary(day)}>Browse media library for selected day</Button>
      <Button disabled={busy} onPress={() => showLibrary()}>Browse recent library photos</Button>
      {busy && <Text accessibilityLiveRegion="polite" style={styles.secondary}>Reading photo data…</Text>}
      {message ? <Banner>{message}</Banner> : null}
      {offerSettings && <Button onPress={() => {
        void Linking.openSettings().catch(() => setMessage('Open LifeCache permissions in Android Settings.'));
      }}>Open Settings</Button>}
      {candidates.map((asset) => (
        <Button
          key={asset.id}
          disabled={busy}
          contentStyle={styles.buttonContent}
          icon={() => <Image source={{ uri: asset.uri }} style={{ width: 24, height: 24 }} />}
          onPress={() => chooseLibraryPhoto(asset)}>
          {asset.filename}
        </Button>
      ))}
      {page?.next && (
        <Button disabled={busy} onPress={() => showLibrary(page.date, page.next)}>Load more photos</Button>
      )}
      {libraryPhoto && <PhotoReading title="Media library" record={libraryPhoto} />}
    </View>
  );
}
