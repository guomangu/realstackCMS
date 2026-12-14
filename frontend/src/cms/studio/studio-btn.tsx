import { Pressable, StyleSheet, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import type { ReactNode } from 'react';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
export function StudioBtn({ children, variant = 'secondary', style, accessibilityRole = 'button', ...props }: PressableProps & { children: ReactNode; variant?: Variant; style?: StyleProp<ViewStyle> }) {
  const theme = useTheme();
  const palette = variant === 'primary' ? { backgroundColor: theme.accent, borderColor: theme.accent } : variant === 'danger' ? { backgroundColor: theme.danger, borderColor: theme.danger } : variant === 'ghost' ? { backgroundColor: 'transparent', borderColor: 'transparent' } : { backgroundColor: theme.backgroundElement, borderColor: theme.glassBorder };
  return <Pressable {...props} aria-checked={accessibilityRole === 'checkbox' ? props.accessibilityState?.checked : undefined} accessibilityRole={accessibilityRole} style={({ pressed }) => StyleSheet.flatten([styles.button, palette, pressed && styles.pressed, style])}>{children}</Pressable>;
}
export const studioButtonStyles = StyleSheet.create({ rowWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two }, row: { flexDirection: 'row', gap: Spacing.two } });
const styles = StyleSheet.create({ button: { minHeight: 44, paddingHorizontal: Spacing.three, borderRadius: Radius.pill, borderWidth: 1, justifyContent: 'center', alignItems: 'center', alignSelf: 'flex-start', cursor: 'pointer' as never }, pressed: { opacity: 0.78 } });
