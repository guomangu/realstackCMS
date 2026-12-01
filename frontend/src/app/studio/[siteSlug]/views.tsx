import { useCallback, useState } from 'react';
import { useStudioSiteSlug } from '@/cms/studio/use-studio-site-slug';
import { Pressable } from 'react-native';

import { AsyncSection } from '@/components/async-section';
import { GlassSurface } from '@/components/glass-surface';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { useCmsQuery } from '@/cms/hooks/use-cms-query';
import { cmsAdmin } from '@/cms/api/cms-admin-client';
import { cmsContent } from '@/cms/api/cms-content-client';
import { ChoiceRow } from '@/cms/studio/choice-row';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { ViewBuilder } from '@/cms/studio/view-builder';
import type { CmsDocumentPage, CmsEntityType } from '@/cms/types';
import { styles } from './views-styles';

/** Atelier Vues — « listes intelligentes » : briques visuelles sans code (docs/14 §6) + aperçu + sauvegarde. */
export default function ViewsScreen() {
  const theme = useTheme();
  const slug = useStudioSiteSlug();
  const entities = useCmsQuery(useCallback((s: AbortSignal) => cmsAdmin.listEntityTypes(slug, s), [slug]), `admin:${slug}:entities`);
  const views = useCmsQuery(useCallback((s: AbortSignal) => cmsAdmin.listViews(slug, s), [slug]), `admin:${slug}:views`);
  const cards = useCmsQuery(useCallback((s: AbortSignal) => cmsAdmin.listCards(slug, s), [slug]), `admin:${slug}:cards`);
  const entityList = (entities.data?.items ?? []) as CmsEntityType[];
  const [entityUid, setEntityUid] = useState('');
  const [preview, setPreview] = useState<CmsDocumentPage | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const selected = entityList.find((e) => e.uid === entityUid) ?? null;

  const runPreview = async (config: Record<string, unknown>) => {
    if (!entityUid) return;
    setPreview(await cmsContent.query(slug, entityUid, { ...config, status: 'all' }));
  };

  const save = async (config: Record<string, unknown>) => {
    if (!entityUid) return;
    const entityCard = ((cards.data?.items ?? []) as { uid: string; entityUid: string }[]).find((c) => c.entityUid === entityUid);
    try {
      await cmsAdmin.createView(slug, {
        uid: `view-${Date.now().toString(36)}`,
        name: `Liste de ${selected?.displayName ?? entityUid}`,
        entityUid,
        queryConfig: config,
        displayMode: 'grid',
        cardTemplateUid: entityCard?.uid ?? '',
      });
      setMsg('Liste enregistrée.');
      views.reload();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Enregistrement impossible.');
    }
  };

  return (
    <ScreenShell title={`Listes intelligentes de /${slug}`}>
      <ThemedText type="smallBold">1. Quoi afficher ?</ThemedText>
      <ThemedText style={[styles.msg, { color: theme.textSecondary }]}>Choisissez le type de fiche à lister (ex. vos produits, articles…).</ThemedText>
      <ChoiceRow
        options={entityList.length ? entityList.map((e) => e.displayName) : ['(créez d’abord un type de fiche dans Entités)']}
        selected={selected?.displayName ?? ''}
        onSelect={(label) => setEntityUid(entityList.find((e) => e.displayName === label)?.uid ?? '')}
      />
      {selected ? <ViewBuilder entity={selected} onPreview={(c) => void runPreview(c)} onSave={(c) => void save(c)} /> : null}
      {msg ? <ThemedText style={styles.msg}>{msg}</ThemedText> : null}
      {preview ? (
        <GlassSurface depth={2} style={styles.panel}>
          <ThemedText type="smallBold">{preview.total} résultat(s)</ThemedText>
          {preview.items.slice(0, 5).map((d) => (
            <ThemedText key={d.id} style={styles.msg}>{d.slug ?? d.id.slice(0, 8)} — {JSON.stringify(d.data).slice(0, 60)}</ThemedText>
          ))}
        </GlassSurface>
      ) : null}
      <AsyncSection loading={views.loading} error={views.error} isEmpty={!views.data || views.data.items.length === 0} loadingLabel="Chargement…" emptyTitle="Aucune liste enregistrée" emptyDescription="Construisez-en une ci-dessus." onRetry={views.reload}>
        {(views.data?.items ?? []).map((v) => (
          <GlassSurface key={(v as { uid: string }).uid} depth={2} style={styles.panel}>
            <ThemedText type="smallBold">{(v as { name?: string }).name ?? (v as { uid: string }).uid}</ThemedText>
            <Pressable accessibilityRole="button" onPress={() => void cmsAdmin.deleteView(slug, (v as { uid: string }).uid).then(views.reload)}>
              <ThemedText style={styles.danger}>Supprimer</ThemedText>
            </Pressable>
          </GlassSurface>
        ))}
      </AsyncSection>
    </ScreenShell>
  );
}
