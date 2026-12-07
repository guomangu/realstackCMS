import { Pressable, StyleSheet, View } from 'react-native';
import { ThemedText } from './themed-text';

export function ErrorBoundaryView({ error, retry }: { error: Error; retry: () => void }) {
  return <View style={styles.container} accessibilityRole="alert">
    <ThemedText accessibilityRole="header" type="subtitle">Une erreur est survenue</ThemedText>
    <ThemedText>Cette page n’a pas pu être affichée. Réessayez ou revenez plus tard.</ThemedText>
    {typeof __DEV__ !== 'undefined' && __DEV__ ? <ThemedText>{error.message}</ThemedText> : null}
    <Pressable accessibilityRole="button" onPress={retry} style={styles.button}>
      <ThemedText style={styles.buttonText}>Réessayer</ThemedText>
    </Pressable>
  </View>;
}
const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  button: { minHeight: 44, paddingHorizontal: 20, justifyContent: 'center', borderRadius: 8, backgroundColor: '#4945ff' },
  buttonText: { color: '#fff', fontWeight: '600' },
});
