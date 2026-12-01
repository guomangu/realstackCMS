import { useCallback, useState } from 'react';
import { useStudioSiteSlug } from '@/cms/studio/use-studio-site-slug';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { AsyncSection } from '@/components/async-section';
import { GlassSurface } from '@/components/glass-surface';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useCmsQuery } from '@/cms/hooks/use-cms-query';
import { cmsAdmin } from '@/cms/api/cms-admin-client';
import { cmsContent } from '@/cms/api/cms-content-client';
import { cmsMedia, type CmsMediaItem } from '@/cms/api/cms-media-client';
import { ChoiceRow } from '@/cms/studio/choice-row';
import { DocCreateBubble } from '@/cms/studio/doc-create-bubble';
import { MediaCard } from '@/cms/studio/media-card';
import { ScreenShell } from '@/cms/studio/screen-shell';
import type { CmsDocument, CmsEntityType } from '@/cms/types';

/** Atelier Médias (DAM) + création de contenu : upload médias, et « + Nouveau » par type de fiche. */
export default function MediaScreen() {
  const theme = useTheme();
  const slug = useStudioSiteSlug();
  const media = useCmsQuery(useCallback((s: AbortSignal) => cmsMedia.list(slug, s, 100), [slug]), `media:${slug}`);
  const entities = useCmsQuery(useCallback((s: AbortSignal) => cmsAdmin.listEntityTypes(slug, s), [slug]), `admin:${slug}:entities`);
  const [focalMode, setFocalMode] = useState(false);
  const [entityUid, setEntityUid] = useState('');
  const [creating, setCreating] = useState(false);
  const entityList = (entities.data?.items ?? []) as CmsEntityType[];
  const selected = entityList.find((e) => e.uid === entityUid) ?? null;
  const docs = useCmsQuery(
    useCallback((s: AbortSignal) => (entityUid ? cmsContent.list(slug, entityUid, { status: 'all', limit: 50 }, s) : Promise.resolve({ items: [] as CmsDocument[] })), [slug, entityUid]),
    `cms:${slug}:${entityUid || 'none'}:docs`
  );

  const pick = () => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*,application/pdf';
    input.onchange = () => {
      const file = input.files?.[0];
      if (file) void cmsMedia.upload(slug, file, file.name).then(media.reload);
    };
    input.click();
  };

  return (
    <ScreenShell title={`Médias de /${slug}`}>
      <View style={styles.toolbar}>
        <Pressable accessibilityRole="button" onPress={pick} style={[styles.button, { backgroundColor: theme.accent }]}>
          <ThemedText style={styles.buttonText}>Uploader</ThemedText>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => setFocalMode((v) => !v)}
          style={[styles.button, styles.toggle, { borderColor: theme.glassBorder, backgroundColor: focalMode ? theme.backgroundSelected : 'transparent' }]}>
          <ThemedText style={{ color: theme.text }}>{focalMode ? '🎯 Mode focal : ON (tap sur une image)' : 'Mode focal : OFF'}</ThemedText>
        </Pressable>
      </View>
      <GlassSurface depth={2} style={styles.panel}>
        <ThemedText type="smallBold">Créer du contenu</ThemedText>
        <ThemedText style={{ color: theme.textSecondary, fontSize: 13 }}>Choisissez un type de fiche, puis créez une fiche (brouillon).</ThemedText>
        <ChoiceRow
          options={entityList.length ? entityList.map((e) => e.displayName) : ['(créez d’abord un type de fiche dans Entités)']}
          selected={selected?.displayName ?? ''}
          onSelect={(label) => {
            setEntityUid(entityList.find((e) => e.displayName === label)?.uid ?? '');
            setCreating(false);
          }}
        />
        {selected ? (
          creating ? (
            <DocCreateBubble siteSlug={slug} entity={selected} onCreated={() => { setCreating(false); docs.reload(); }} onClose={() => setCreating(false)} />
          ) : (
            <Pressable accessibilityRole="button" onPress={() => setCreating(true)} style={[styles.button, { backgroundColor: theme.accent }]}>
              <ThemedText style={styles.buttonText}>+ Nouveau « {selected.displayName} »</ThemedText>
            </Pressable>
          )
        ) : null}
        {selected ? (
          <AsyncSection
            loading={docs.loading}
            error={docs.error}
            isEmpty={!docs.data || docs.data.items.length === 0}
            loadingLabel="Chargement…"
            emptyTitle="Aucune fiche"
            emptyDescription="Créez-en une avec le bouton ci-dessus."
            onRetry={docs.reload}>
            <View style={styles.docList}>
              {(docs.data?.items ?? []).map((doc) => (
                <View key={doc.id} style={[styles.docRow, { backgroundColor: theme.backgroundElement, borderColor: theme.glassBorder }]}>
                  <ThemedText style={styles.docLabel}>{doc.slug ?? doc.id.slice(0, 8)}</ThemedText>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      const doDelete = () => void cmsContent.remove(slug, entityUid, doc.id).then(docs.reload);
                      if (Platform.OS === 'web') {
                        if (window.confirm(`Supprimer « ${doc.slug ?? doc.id.slice(0, 8)} » ?`)) doDelete();
                      }
                    }}>
                    <ThemedText style={{ color: theme.danger, fontWeight: '600', fontSize: 13 }}>Supprimer</ThemedText>
                  </Pressable>
                </View>
              ))}
            </View>
          </AsyncSection>
        ) : null}
      </GlassSurface>
      <AsyncSection
        loading={media.loading}
        error={media.error}
        isEmpty={!media.data || media.data.items.length === 0}
        loadingLabel="Chargement des médias…"
        emptyTitle="Aucun média"
        emptyDescription="Uploadez une image ou un PDF."
        onRetry={media.reload}>
        <View style={styles.grid}>
          {(media.data?.items ?? []).map((item: CmsMediaItem) => (
            <MediaCard key={item.id} siteSlug={slug} item={item} focalMode={focalMode} onChanged={media.reload} />
          ))}
        </View>
      </AsyncSection>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  toolbar: { flexDirection: 'row', gap: Spacing.two },
  button: { minHeight: 44, paddingHorizontal: Spacing.three, borderRadius: Radius.pill, justifyContent: 'center', alignSelf: 'flex-start' },
  toggle: { borderWidth: 1 },
  buttonText: { color: '#ffffff', fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  panel: { padding: Spacing.three, gap: Spacing.two },
  docList: { gap: Spacing.one },
  docRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, borderWidth: 1, borderRadius: Radius.input, paddingHorizontal: Spacing.two },
  docLabel: { fontSize: 15 },
});
