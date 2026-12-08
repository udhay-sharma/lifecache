import DateTimePicker from '@react-native-community/datetimepicker';
import { Calendar } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { useStyles } from './lifecache-ui';
import { type DayPickerProps, formatDay } from '@/reconstruction/dates';
import { cardRadius, space } from '@/theme';
import { useAppTheme } from '@/theme-context';

export function DayPicker({ value, onChange }: DayPickerProps) {
  const { colors, scheme } = useAppTheme();
  const styles = useStyles();
  const dayStyles = useMemo(() => StyleSheet.create({
    field: {
      minHeight: 52, borderRadius: cardRadius, borderWidth: 1, borderColor: colors.controlBorder,
      backgroundColor: colors.surface, paddingHorizontal: space.lg, paddingVertical: space.sm,
    },
  }), [colors]);
  const [open, setOpen] = useState(false);
  const date = formatDay(value);

  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={date} onPress={() => setOpen(true)}
        style={({ pressed }) => [dayStyles.field, styles.cardTop, pressed && styles.pressed]}>
        <Text style={[styles.cardTitle, styles.fill]}>{date}</Text>
        <Calendar size={20} color={colors.secondary} accessible={false} />
      </Pressable>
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
