import { useState } from 'react';
import { Text, View } from 'react-native';
import { Button, TextInput } from 'react-native-paper';

import { useStyles } from '@/components/lifecache-ui';
import { calendarVenueSuggestions, nearbyPlaces } from '@/reconstruction/places';
import type { PhotoRecord } from '@/reconstruction/records';
import { useSession } from '@/reconstruction/session';

export function PhotoPlaceDetails({ photo }: { photo: PhotoRecord }) {
  const styles = useStyles();
  const { state, dispatch } = useSession();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  if (!photo.coordinates) return null;

  const matches = nearbyPlaces(photo.coordinates, state.places);
  const place = matches.length === 1 ? matches[0] : undefined;
  const suggestions = calendarVenueSuggestions(photo, state.records);

  function save(venue: string) {
    dispatch({ type: 'confirmPlace', photoId: photo.id, venue });
    setName('');
    setEditing(false);
  }

  return (
    <View style={styles.card}>
      <Text style={styles.heading}>Place</Text>
      {place ? (
        <>
          <Text style={styles.cardTitle}>{place.name}</Text>
          <Text style={styles.secondary}>Confirmed names: {place.aliases.join(', ')}</Text>
        </>
      ) : (
        <Text style={styles.secondary}>
          Location recorded: {photo.coordinates.latitude.toFixed(5)}, {photo.coordinates.longitude.toFixed(5)}
        </Text>
      )}
      {matches.length > 1 ? (
        <Text style={styles.secondary}>More than one confirmed place is nearby. The place is unresolved.</Text>
      ) : editing ? (
        <>
          {suggestions.length > 0 && <Text style={styles.secondary}>Calendar venues around this time</Text>}
          {suggestions.map((venue) => (
            <Button key={venue} mode="outlined" onPress={() => save(venue)}>{venue}</Button>
          ))}
          <TextInput label="Place name" value={name} onChangeText={setName} />
          <Button mode="contained" disabled={!name.trim()} onPress={() => save(name)}>Save place name</Button>
          <Button onPress={() => setEditing(false)}>Cancel</Button>
        </>
      ) : (
        <Button mode="outlined" onPress={() => setEditing(true)}>
          {place ? 'Add a name for this place' : 'Name this place'}
        </Button>
      )}
    </View>
  );
}
