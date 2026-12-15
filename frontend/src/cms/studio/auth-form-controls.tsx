import type { PropsWithChildren } from 'react';
import { Pressable } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { GlassSurface } from '@/components/glass-surface';
import { useTheme } from '@/hooks/use-theme';
import { styles } from './login-styles';

export function AuthLink({ children, onPress }: PropsWithChildren<{ onPress: () => void }>) {
  const theme = useTheme();
  return <Pressable accessibilityRole="link" onPress={onPress} style={styles.button}>
    <ThemedText style={{ color: theme.accent }}>{children}</ThemedText>
  </Pressable>;
}

export function AuthSubmit({ label, busy, disabled, onPress }: {
  label: string; busy: boolean; disabled: boolean; onPress: () => void;
}) {
  const theme = useTheme();
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled: disabled || busy, busy }}
    disabled={disabled || busy} onPress={onPress}
    style={[styles.button, { backgroundColor: theme.accent }, (disabled || busy) && styles.pressed]}>
    <ThemedText style={styles.buttonText}>{busy ? 'En cours…' : label}</ThemedText>
  </Pressable>;
}

export function AuthFeedback({ error, success }: { error?: string | null; success?: string | null }) {
  const theme = useTheme();
  if (error) return <ThemedText accessibilityRole="alert" accessibilityLiveRegion="assertive" style={{ color: theme.danger }}>{error}</ThemedText>;
  if (success) return <ThemedText accessibilityLiveRegion="polite" style={{ color: theme.text }}>{success}</ThemedText>;
  return null;
}

export function AuthLinkUnavailable({ message, onBack }: { message: string; onBack: () => void }) {
  return <GlassSurface><AuthFeedback error={message} /><AuthLink onPress={onBack}>Retour à la connexion</AuthLink></GlassSurface>;
}
