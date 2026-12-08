import { cardRadius, space } from '@/theme';
import { useAppTheme } from '@/theme-context';
import { type DayPickerProps, formatDay } from '@/reconstruction/dates';

export function DayPicker({ value, onChange }: DayPickerProps) {
  const { colors, scheme } = useAppTheme();
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const day = String(value.getDate()).padStart(2, '0');

  return (
    <input
      aria-label={formatDay(value)}
      type="date"
      value={value.getFullYear() + '-' + month + '-' + day}
      style={{
        colorScheme: scheme,
        width: '100%',
        boxSizing: 'border-box',
        minHeight: 52,
        borderRadius: cardRadius,
        border: '1px solid ' + colors.controlBorder,
        backgroundColor: colors.surface,
        color: colors.text,
        padding: '0 ' + space.lg + 'px',
      }}
      onChange={({ currentTarget }) => {
        const [year, month, day] = currentTarget.value.split('-').map(Number);
        if (year && month && day) {
          onChange(new Date(year, month - 1, day));
        }
      }}
    />
  );
}
