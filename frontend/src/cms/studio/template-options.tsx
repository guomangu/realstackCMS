import { Pressable, StyleSheet, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function TemplateOptions({ templates, disabled, busyId, onSelect }: { templates: { id: string; name: string; hint: string }[]; disabled: boolean; busyId: string | null; onSelect: (id: string) => void }) {
  const theme = useTheme();
  return <View style={styles.row}>{templates.map((template, idx) => <Pressable key={template.id} accessibilityRole="button" disabled={disabled} onPress={() => onSelect(template.id)} style={[styles.tpl, { backgroundColor: theme.backgroundElement, borderColor: theme.glassBorder }]}>
    <View style={styles.tplHeading}><View style={[styles.badge, { backgroundColor: theme.accent }]}><ThemedText style={styles.number}>{idx + 1}</ThemedText></View><ThemedText style={styles.name}>{template.name}</ThemedText></View>
    <ThemedText style={[styles.hint, { color: theme.textSecondary }]}>{template.hint}</ThemedText>
    <ThemedText style={{ color: theme.accent, fontWeight: '600' }}>{busyId === template.id ? 'Création…' : 'Choisir ce modèle'}</ThemedText>
  </Pressable>)}</View>;
}
const styles = StyleSheet.create({ row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two }, tpl: { flex: 1, minWidth: 180, minHeight: 48, borderRadius: Radius.input, borderWidth: 1, padding: Spacing.two, gap: Spacing.one }, tplHeading: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two }, badge: { width: 32, height: 32, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center' }, number: { color: '#ffffff', fontWeight: '700' }, name: { fontSize: 16, fontWeight: '600' }, hint: { fontSize: 14 } });
