import { Alert, Platform, Pressable, View } from 'react-native';
import { AsyncSection } from '@/components/async-section';
import { GlassSurface } from '@/components/glass-surface';
import { ThemedText } from '@/components/themed-text';
import type { CmsCardTemplate, CmsDocument } from '@/cms/types';
import type { useTheme } from '@/hooks/use-theme';
import { RecursiveCard } from '@/cms/renderer/recursive-card';
import type { StudioDisplayMode } from '@/cms/studio/display-mode-picker';
import { cmsContent } from '@/cms/api/cms-content-client';
import { styles } from '@/app/studio/[siteSlug]/content/[entityUid]-styles';

type DocsQuery = { data: { items: CmsDocument[] } | null; loading: boolean; error: string | null; reload: () => void };

/** Grille/liste des documents de l'atelier Contenus (extrait pour rester < 100 lignes). */
export function ContentDocGrid({
  docs,
  mode,
  template,
  templatesByUid,
  slug,
  theme,
  onOpenDoc,
}: {
  docs: DocsQuery;
  mode: StudioDisplayMode;
  template: CmsCardTemplate | undefined;
  templatesByUid: Map<string, CmsCardTemplate>;
  slug: string;
  theme: ReturnType<typeof useTheme>;
  onOpenDoc: (doc: CmsDocument) => void;
}) {
  const removeDoc = (doc: CmsDocument) => {
    const doDelete = () => void cmsContent.remove(slug, doc.entityUid, doc.id).then(docs.reload);
    if (Platform.OS === 'web') {
      if (window.confirm(`Supprimer le document « ${doc.slug ?? doc.id.slice(0, 8)} » ?`)) doDelete();
    } else {
      Alert.alert('Supprimer le document', `Supprimer « ${doc.slug ?? doc.id.slice(0, 8)} » ?`, [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Supprimer', style: 'destructive', onPress: doDelete },
      ]);
    }
  };

  return (
    <AsyncSection
      loading={docs.loading}
      error={docs.error}
      isEmpty={!docs.data || docs.data.items.length === 0}
      loadingLabel="Chargement des documents…"
      emptyTitle="Aucun document"
      emptyDescription="Créez-en un depuis une carte (tag + Nouveau) ou via l'API."
      onRetry={docs.reload}>
      <View style={mode === 'grid' ? styles.grid : styles.list}>
        {(docs.data?.items ?? []).map((doc: CmsDocument) =>
          template ? (
            <View key={doc.id}>
              <Pressable onPress={() => onOpenDoc(doc)} accessibilityRole="button">
                <RecursiveCard doc={doc} template={template} templatesByUid={templatesByUid} depth={2} siteSlug={slug} />
              </Pressable>
              <Pressable accessibilityRole="button" onPress={() => removeDoc(doc)} style={styles.deleteDoc}>
                <ThemedText style={{ color: theme.danger, fontWeight: '600', fontSize: 13 }}>Supprimer</ThemedText>
              </Pressable>
            </View>
          ) : (
            <GlassSurface key={doc.id} depth={2}>
              <ThemedText type="smallBold">{doc.slug ?? doc.id.slice(0, 8)}</ThemedText>
              <ThemedText style={{ color: theme.textSecondary }}>{JSON.stringify(doc.data).slice(0, 120)}</ThemedText>
              <Pressable accessibilityRole="button" onPress={() => removeDoc(doc)} style={styles.deleteDoc}>
                <ThemedText style={{ color: theme.danger, fontWeight: '600', fontSize: 13 }}>Supprimer</ThemedText>
              </Pressable>
            </GlassSurface>
          )
        )}
      </View>
    </AsyncSection>
  );
}
