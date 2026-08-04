import colors from '@/constants/colors';
import { useTheme } from '@/context/ThemeContext';

/**
 * Returns the full set of design tokens for the active colour scheme.
 *
 * The active scheme is resolved from the user's manual preference stored
 * in ThemeContext (dark / light / system).  Falls back to the dark palette
 * when the preference is 'system' and the OS scheme is not 'light'.
 *
 * Also re-exports `zones` (training zone colours) and `radius` so
 * callers only need a single import.
 */
export function useColors() {
  const { isDark } = useTheme();
  const palette = isDark ? colors.dark : colors.light;
  return { ...palette, radius: colors.radius, zones: colors.zones };
}
