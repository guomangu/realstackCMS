import { useState } from 'react';
import { Pressable, StyleSheet, TextInput } from 'react-native';
import { GlassSurface } from '@/components/glass-surface';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { cmsAdmin } from '../api/cms-admin-client';

/** Bulle "+ Entité" progressive : 2 champs (uid + nom affiché). */
export function EntityCreateBubble({ siteSlug, onCreated }: { siteSlug: string; onCreated: () => void }) {
  const theme = useTheme();
  const [newUid, setNewUid] = useState('');
  const [newName, setNewName] = useState('');
  const [error, setError] = useState<string | null>(null);

  const createEntity = async () => {
    setError(null);
    try {
      await cmsAdmin.createEntityType(siteSlug, {
        uid: newUid.trim(),
        displayName: newName.trim(),
        singularName: newUid.trim(),
        pluralName: `${newUid.trim()}s`,
      });
      setNewUid('');
      setNewName('');
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Création impossible.');
    }
  };

  return (
    <GlassSurface depth={2}>
      <ThemedText type="smallBold">+ Entité (2 champs)</ThemedText>
      <TextInput
        placeholder="uid (ex. article)"
        value={newUid}
        onChangeText={setNewUid}
        autoCapitalize="none"
        style={[styles.input, { color: theme.text, borderColor: theme.glassBorder }]}
        placeholderTextColor={theme.textSecondary}
      />
      <TextInput
        placeholder="Nom affiché"
        value={newName}
        onChangeText={setNewName}
        style={[styles.input, { color: theme.text, borderColor: theme.glassBorder }]}
        placeholderTextColor={theme.textSecondary}
      />
      {error ? <ThemedText style={{ color: theme.danger }}>{error}</ThemedText> : null}
      <Pressable
        accessibilityRole="button"
        onPress={() => void createEntity()}
        disabled={!newUid.trim() || !newName.trim()}
        style={[styles.tagButton, { backgroundColor: theme.accent, opacity: newUid.trim() && newName.trim() ? 1 : 0.5 }]}>
        <ThemedText style={styles.tagText}>Créer l&apos;entité</ThemedText>
      </Pressable>
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  input: { minHeight: 48, borderWidth: 1, borderRadius: Radius.input, paddingHorizontal: Spacing.three, fontSize: 17 },
  tagButton: { minHeight: 48, paddingHorizontal: Spacing.three, borderRadius: Radius.pill, justifyContent: 'center', alignSelf: 'flex-start' },
  tagText: { color: '#f3f9ff', fontSize: 16, fontWeight: '600' },
});
