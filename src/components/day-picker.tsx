import DateTimePicker from '@react-native-community/datetimepicker';
import { Calendar } from 'lucide-react-native';
import { useState } from 'react';
import { Button } from 'react-native-paper';

import { useStyles } from './lifecache-ui';
import { useAppTheme } from '@/theme-context';
import { type DayPickerProps, formatDay } from '@/reconstruction/dates';

export function DayPicker({ value, onChange }: DayPickerProps) {
  const { scheme } = useAppTheme();
  const styles = useStyles();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        mode="outlined"
        contentStyle={styles.buttonContent}
        style={styles.button}
        icon={({ size, color }) => <Calendar size={size} color={color} />}
        onPress={() => setOpen(true)}>
        {formatDay(value)}
      </Button>
      {open && (
        <DateTimePicker
          value={value}
          mode="date"
          themeVariant={scheme}
          onValueChange={(_event, day) => {
            setOpen(false);
            onChange(day);
          }}
          onDismiss={() => setOpen(false)}
        />
      )}
    </>
  );
}
