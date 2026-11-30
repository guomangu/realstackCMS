import { useCallback, useState } from 'react';
import { Platform, Pressable, ScrollView, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AsyncSection } from '@/components/async-section';
import { GlassSurface } from '@/components/glass-surface';
import { ThemedText } from '@/components/themed-text';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useCmsQuery } from '@/cms/hooks/use-cms-query';
import { cmsAdmin } from '@/cms/api/cms-admin-client';
import { cmsContent } from '@/cms/api/cms-content-client';
import { RecursiveCard } from '@/cms/renderer/recursive-card';
import { DisplayModePicker, type StudioDisplayMode } from '@/cms/studio/display-mode-picker';
import { DocEditorOverlay } from '@/cms/studio/doc-editor-overlay';
import type { CmsCardTemplate, CmsDocument } from '@/cms/types';
import { styles } from './[entityUid]-styles';

/** Atelier Contenus : cartes + édition inline + surcouches collaboration (verrou, workflow, révisions, i18n). */
export default function ContentScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ siteSlug: string; entityUid: string }>();
  const slug = String(params.siteSlug);
  const entityUid = String(params.entityUid);
  const [mode, setMode] = useState<StudioDisplayMode>('grid');
  const [editing, setEditing] = useState<{ doc: CmsDocument; field: string } | null>(null);

  const fetchCards = useCallback((signal: AbortSignal) => cmsAdmin.listCards(slug, signal), [slug]);
  const fetchDocs = useCallback(
    (signal: AbortSignal) => cmsContent.list(slug, entityUid, { status: 'all', limit: 50, populate: ['*'] }, signal),
    [slug, entityUid]
  );
  const fetchSite = useCallback((signal: AbortSignal) => cmsAdmin.getSite(slug, signal), [slug]);
  const fetchEntities = useCallback((signal: AbortSignal) => cmsAdmin.listEntityTypes(slug, signal), [slug]);
  const fetchComponents = useCallback((signal: AbortSignal) => cmsAdmin.listComponents(slug, signal), [slug]);
  const cards = useCmsQuery(fetchCards, `admin:${slug}:cards`);
  const docs = useCmsQuery(fetchDocs, `cms:${slug}:${entityUid}:${mode}`);
  const site = useCmsQuery(fetchSite, `admin:${slug}:site`);
  const entities = useCmsQuery(fetchEntities, `admin:${slug}:entities`);
  const components = useCmsQuery(fetchComponents, `admin:${slug}:components`);
  const entityFields = entities.data?.items.find((e) => e.uid === entityUid)?.fields ?? [];
  const blocksField = entityFields.find((f) => f.fieldType === 'blocks');
  const richtextField = entityFields.find((f) => f.fieldType === 'richtext');
  const template = ((cards.data?.items ?? []) as CmsCardTemplate[]).find((c) => c.entityUid === entityUid);
  const templatesByUid = new Map(((cards.data?.items ?? []) as CmsCardTemplate[]).map((c) => [c.uid, c]));

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: theme.background }]}
      contentContainerStyle={[
        styles.container,
        { paddingTop: Platform.OS === 'web' ? 24 : insets.top + Spacing.two, paddingBottom: insets.bottom + BottomTabInset + Spacing.four },
      ]}>
      <View style={styles.inner}>
        <ThemedText type="subtitle" style={styles.heading}>
          Contenus : {entityUid}
        </ThemedText>
        <DisplayModePicker mode={mode} onChange={setMode} />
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
                <Pressable key={doc.id} onPress={() => setEditing({ doc, field: '' })} accessibilityRole="button">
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
        {editing ? (
          <DocEditorOverlay
            siteSlug={slug}
            entityUid={entityUid}
            doc={editing.doc}
            site={site.data ?? null}
            blocksField={blocksField}
            components={components.data?.items ?? []}
            richtextField={richtextField}
            onSaved={docs.reload}
            onClose={() => setEditing(null)}
          />
        ) : null}
      </View>
    </ScrollView>
  );
}
