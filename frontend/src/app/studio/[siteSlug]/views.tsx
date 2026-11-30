import { useCallback, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';

import { AsyncSection } from '@/components/async-section';
import { GlassSurface } from '@/components/glass-surface';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { useCmsQuery } from '@/cms/hooks/use-cms-query';
import { cmsAdmin } from '@/cms/api/cms-admin-client';
import { cmsContent } from '@/cms/api/cms-content-client';
import { ChoiceRow } from '@/cms/studio/choice-row';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { FILTER_OPS, rowsToFilters, rowsToViewConfig, type FilterRow } from '@/cms/studio/view-query-builder';
import type { CmsDocumentPage, CmsEntityType } from '@/cms/types';
import { styles } from './views-styles';

/** Atelier Vues — constructeur visuel de filtres/tris + aperçu direct (query) + sauvegarde. */
export default function ViewsScreen() {
  const theme = useTheme();
  const { siteSlug } = useLocalSearchParams<{ siteSlug: string }>();
  const slug = String(siteSlug);
  const entities = useCmsQuery(useCallback((s: AbortSignal) => cmsAdmin.listEntityTypes(slug, s), [slug]), `admin:${slug}:entities`);
  const views = useCmsQuery(useCallback((s: AbortSignal) => cmsAdmin.listViews(slug, s), [slug]), `admin:${slug}:views`);
  const entityList = (entities.data?.items ?? []) as CmsEntityType[];
  const [entityUid, setEntityUid] = useState('');
  const [rows, setRows] = useState<FilterRow[]>([{ field: '', op: '$eq', value: '' }]);
  const [sort, setSort] = useState('');
  const [limit, setLimit] = useState('20');
  const [preview, setPreview] = useState<CmsDocumentPage | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const runPreview = async () => {
    if (!entityUid) return;
    setPreview(await cmsContent.query(slug, entityUid, { filters: rowsToFilters(rows), sort: sort || undefined, limit: Number(limit) || 20, status: 'all' }));
  };

  const save = async () => {
    if (!entityUid) return;
    try {
      await cmsAdmin.createView(slug, { uid: `view-${Date.now().toString(36)}`, name: `${entityUid} filtré`, entityUid, queryConfig: rowsToViewConfig(entityUid, rows, sort, Number(limit) || 20), displayMode: 'grid', cardTemplateUid: '' });
      setMsg('Vue sauvegardée.');
      views.reload();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Sauvegarde impossible.');
    }
  };

  const setRow = (i: number, patch: Partial<FilterRow>) => setRows(rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));

  return (
    <ScreenShell title={`Vues de /${slug}`}>
      <ChoiceRow options={entityList.map((e) => e.uid)} selected={entityUid} onSelect={setEntityUid} />
      {rows.map((row, i) => (
        <View key={i} style={styles.filterRow}>
          <TextInput style={[styles.input, styles.field, { backgroundColor: theme.glass, color: theme.text, borderColor: theme.glassBorder }]} value={row.field} onChangeText={(v) => setRow(i, { field: v })} placeholder="champ" placeholderTextColor={theme.textSecondary} />
          <ChoiceRow options={[...FILTER_OPS]} selected={row.op} onSelect={(op) => setRow(i, { op: op as FilterRow['op'] })} />
          <TextInput style={[styles.input, { backgroundColor: theme.glass, color: theme.text, borderColor: theme.glassBorder }]} value={row.value} onChangeText={(v) => setRow(i, { value: v })} placeholder="valeur" placeholderTextColor={theme.textSecondary} />
          <Pressable accessibilityRole="button" onPress={() => setRows(rows.filter((_, idx) => idx !== i))}><ThemedText style={styles.danger}>✕</ThemedText></Pressable>
        </View>
      ))}
      <Pressable accessibilityRole="button" onPress={() => setRows([...rows, { field: '', op: '$eq', value: '' }])}><ThemedText style={styles.link}>+ filtre</ThemedText></Pressable>
      <View style={styles.filterRow}>
        <TextInput style={[styles.input, { backgroundColor: theme.glass, color: theme.text, borderColor: theme.glassBorder }]} value={sort} onChangeText={setSort} placeholder="tri (ex. -createdAt)" placeholderTextColor={theme.textSecondary} />
        <TextInput style={[styles.input, styles.limit, { backgroundColor: theme.glass, color: theme.text, borderColor: theme.glassBorder }]} value={limit} onChangeText={setLimit} placeholder="20" keyboardType="number-pad" placeholderTextColor={theme.textSecondary} />
      </View>
      <View style={styles.filterRow}>
        <Pressable accessibilityRole="button" disabled={!entityUid} onPress={() => void runPreview()} style={[styles.button, { backgroundColor: theme.accent }]}>
          <ThemedText style={styles.buttonText}>Aperçu</ThemedText>
        </Pressable>
        <Pressable accessibilityRole="button" disabled={!entityUid} onPress={() => void save()} style={[styles.button, styles.save, { borderColor: theme.glassBorder }]}>
          <ThemedText style={{ color: theme.text }}>Sauvegarder la vue</ThemedText>
        </Pressable>
      </View>
      {msg ? <ThemedText style={styles.msg}>{msg}</ThemedText> : null}
      {preview ? (
        <GlassSurface depth={2} style={styles.panel}>
          <ThemedText type="smallBold">{preview.total} résultat(s)</ThemedText>
          {preview.items.slice(0, 5).map((d) => (
            <ThemedText key={d.id} style={styles.msg}>{d.slug ?? d.id.slice(0, 8)} — {JSON.stringify(d.data).slice(0, 60)}</ThemedText>
          ))}
        </GlassSurface>
      ) : null}
      <AsyncSection loading={views.loading} error={views.error} isEmpty={!views.data || views.data.items.length === 0} loadingLabel="Chargement…" emptyTitle="Aucune vue sauvegardée" emptyDescription="Construisez-en une ci-dessus." onRetry={views.reload}>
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
