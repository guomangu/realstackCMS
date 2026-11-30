import { Pressable, View } from 'react-native';
import { AsyncSection } from '@/components/async-section';
import { GlassSurface } from '@/components/glass-surface';
import { ThemedText } from '@/components/themed-text';
import type { CmsCardTemplate, CmsDocument } from '@/cms/types';
import type { useTheme } from '@/hooks/use-theme';
import { RecursiveCard } from '@/cms/renderer/recursive-card';
import type { StudioDisplayMode } from '@/cms/studio/display-mode-picker';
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
            <Pressable key={doc.id} onPress={() => onOpenDoc(doc)} accessibilityRole="button">
              <RecursiveCard doc={doc} template={template} templatesByUid={templatesByUid} depth={2} siteSlug={slug} />
            </Pressable>
          ) : (
            <GlassSurface key={doc.id} depth={2}>
              <ThemedText type="smallBold">{doc.slug ?? doc.id.slice(0, 8)}</ThemedText>
              <ThemedText style={{ color: theme.textSecondary }}>{JSON.stringify(doc.data).slice(0, 120)}</ThemedText>
            </GlassSurface>
          )
        )}
      </View>
    </AsyncSection>
  );
}
