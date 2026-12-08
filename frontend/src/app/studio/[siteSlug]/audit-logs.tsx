import { useCallback, useEffect, useState } from 'react';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { View } from 'react-native';
import { useStudioSiteSlug } from '@/cms/studio/use-studio-site-slug';
import { FormField } from '@/cms/studio/form-field';
import { AsyncSection } from '@/components/async-section';
import { ThemedText } from '@/components/themed-text';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { useCmsQuery } from '@/cms/hooks/use-cms-query';
import { cmsAudit } from '@/cms/api/cms-audit-client';
import { cmsWebhooks, type DlqItem } from '@/cms/api/cms-webhooks-client';
export default function AuditLogsScreen() {
  const slug = useStudioSiteSlug(); const [action, setAction] = useState(''); const [actor, setActor] = useState(''); const [from, setFrom] = useState(''); const [to, setTo] = useState(''); const [page, setPage] = useState(0); const [error, setError] = useState('');
  const params = `?${new URLSearchParams({ ...(action ? { action } : {}), ...(actor ? { actor } : {}), ...(from ? { from } : {}), ...(to ? { to } : {}), limit: '25', offset: String(page * 25) })}`;
  const query = useCmsQuery(useCallback((signal: AbortSignal) => cmsAudit.list(slug, params, signal), [slug, params]), `audit:${slug}:${params}`);
  const download = async (format: 'csv' | 'json') => { try { const data = await cmsAudit.export(slug, format); setError(''); if (typeof document !== 'undefined') { const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([data], { type: format === 'csv' ? 'text/csv' : 'application/json' })); link.download = `audit.${format}`; link.click(); URL.revokeObjectURL(link.href); } } catch (reason) { setError(reason instanceof Error ? reason.message : 'Export impossible.'); } };
  const [deadLetters, setDeadLetters] = useState<DlqItem[]>([]);
  const loadReplay = useCallback(() => cmsWebhooks.listDlq(slug).then((result) => setDeadLetters(result.items ?? [])).catch(() => setError('Impossible de charger les événements à rejouer.')), [slug]);
  useEffect(() => { void loadReplay(); }, [loadReplay]);
  return <ScreenShell title="Journal d’activité"><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}><FormField label="Action" value={action} onChangeText={(value) => { setAction(value); setPage(0); }} /><FormField label="Acteur" value={actor} onChangeText={(value) => { setActor(value); setPage(0); }} /><FormField label="Depuis" value={from} onChangeText={setFrom} placeholder="AAAA-MM-JJ" /><FormField label="Jusqu’à" value={to} onChangeText={setTo} placeholder="AAAA-MM-JJ" /></View>
    <View style={{ flexDirection: 'row', gap: 12 }}><StudioBtn onPress={() => void download('csv')}><ThemedText>Exporter CSV</ThemedText></StudioBtn><StudioBtn onPress={() => void download('json')}><ThemedText>Exporter JSON</ThemedText></StudioBtn></View>
    {error ? <ThemedText accessibilityRole="alert">{error}</ThemedText> : null}<AsyncSection loading={query.loading} error={query.error} isEmpty={!query.data?.items.length} loadingLabel="Chargement…" emptyTitle="Aucune activité" emptyDescription="Essayez d’élargir les filtres." onRetry={query.reload}>{(query.data?.items ?? []).map((entry) => <ThemedText key={entry.id}>{entry.createdAt} · {entry.action} · {entry.actor ?? 'Système'} · {String(entry.metadata?.resource ?? '')}</ThemedText>)}</AsyncSection>
    <View style={{ gap: 8, padding: 12, borderWidth: 1 }}><ThemedText type="subtitle">Edge hooks · Replay</ThemedText><StudioBtn onPress={() => void cmsWebhooks.replayAllDlq(slug).then(loadReplay)}><ThemedText>Rejouer tous les événements</ThemedText></StudioBtn>{deadLetters.map((item) => <View key={item.id} style={{ flexDirection: 'row', gap: 10 }}><ThemedText>{item.id} · {item.status} · {item.attempts} tentatives</ThemedText><StudioBtn onPress={() => void cmsWebhooks.replayDlq(slug, item.id).then(loadReplay)}><ThemedText>Rejouer</ThemedText></StudioBtn></View>)}</View>
    <View style={{ flexDirection: 'row', gap: 16 }}><StudioBtn onPress={() => setPage(Math.max(0, page - 1))}><ThemedText>Précédent</ThemedText></StudioBtn><ThemedText>Page {page + 1}</ThemedText><StudioBtn onPress={() => setPage(page + 1)}><ThemedText>Suivant</ThemedText></StudioBtn></View>
  </ScreenShell>;
}
