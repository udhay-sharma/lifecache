import { Colors } from '@/constants/theme';
import { scheme } from '@/theme';

export function useTheme() {
  return Colors[scheme];
}
