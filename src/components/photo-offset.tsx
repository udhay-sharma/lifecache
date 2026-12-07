import { useState } from 'react';
import { Text, View } from 'react-native';
import { Button, TextInput } from 'react-native-paper';
import { useStyles } from './lifecache-ui';

export function PhotoOffset({ value, onChange }: { value?: string; onChange: (value?: string) => void }) {
  const styles = useStyles();
  const [editing, setEditing] = useState(false);
  const [input, setInput] = useState(value ?? '');
  const offset = input.trim();
  const valid = /^[+-](?:(?:0\d|1[0-3]):[0-5]\d|14:00)$/.test(offset);
  return <View style={styles.card}>
    <Text style={styles.cardTitle}>Capture time zone</Text>
    <Text style={styles.secondary}>{value ? 'Selected offset: UTC' + value : 'Using the phone time zone'}</Text>
    {editing ? <>
      <TextInput label="UTC offset at capture" placeholder="+05:30" value={input} onChangeText={setInput} />
      <Text style={styles.secondary}>Enter the offset on the day of the photo, for example +05:30 or -04:00.</Text>
      <Button disabled={!valid} onPress={() => { onChange(offset); setEditing(false); }}>Apply offset</Button>
      <Button onPress={() => setEditing(false)}>Cancel</Button>
    </> : <Button onPress={() => { setInput(value ?? ''); setEditing(true); }}>Change time zone</Button>}
    {value && <Button onPress={() => { onChange(); setEditing(false); }}>Use phone time zone</Button>}
  </View>;
}
