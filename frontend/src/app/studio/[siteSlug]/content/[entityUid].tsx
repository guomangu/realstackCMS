import { useCallback, useState } from 'react';
import { Platform, ScrollView, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useStudioSiteSlug } from '@/cms/studio/use-studio-site-slug';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemedText } from '@/components/themed-text';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useCmsQuery } from '@/cms/hooks/use-cms-query';
import { cmsAdmin } from '@/cms/api/cms-admin-client';
import { cmsContent } from '@/cms/api/cms-content-client';
import { DisplayModePicker, type StudioDisplayMode } from '@/cms/studio/display-mode-picker';
import { DocEditorOverlay } from '@/cms/studio/doc-editor-overlay';
import { ContentDocGrid } from '@/cms/studio/content-doc-grid';
import { LivePreviewPane } from '@/cms/studio/live-preview-pane';
import { usePreviewEdit } from '@/cms/studio/use-preview-edit';
import type { CmsCardTemplate } from '@/cms/types';
import { styles } from '@/cms/studio/styles/content-entity-styles';

/** Atelier Contenus : cartes + édition inline + surcouches collaboration (verrou, workflow, révisions, i18n). */
export default function ContentScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ siteSlug: string; entityUid: string }>();
  const slug = useStudioSiteSlug();
  const entityUid = String(params.entityUid);
  const [mode, setMode] = useState<StudioDisplayMode>('grid');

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
  const docEditor = usePreviewEdit(slug, docs.reload);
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
        <LivePreviewPane siteSlug={slug} onEdit={docEditor.onEdit} />
        <ContentDocGrid docs={docs} mode={mode} template={template} templatesByUid={templatesByUid} slug={slug} theme={theme} onOpenDoc={(doc) => docEditor.open(doc, '')} />
        {docEditor.editing ? (
          <DocEditorOverlay
            siteSlug={slug}
            entityUid={entityUid}
            doc={docEditor.editing.doc}
            site={site.data ?? null}
            blocksField={blocksField}
            components={components.data?.items ?? []}
            richtextField={richtextField}
            onSaved={docEditor.handleSaved}
            onClose={docEditor.close}
          />
        ) : null}
      </View>
    </ScrollView>
  );
}
