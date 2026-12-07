import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { GlassSurface } from '@/components/glass-surface';
import { ThemedText } from '@/components/themed-text';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { useCmsQuery } from '@/cms/hooks/use-cms-query';
import { cmsWebhooks, type DlqItem } from '@/cms/api/cms-webhooks-client';
export function DlqPanel({ siteSlug }: { siteSlug: string }) {
  const query = useCmsQuery(useCallback(() => cmsWebhooks.listDlq(siteSlug), [siteSlug]), `dlq:${siteSlug}`);
  const [message, setMessage] = useState('');
  const replayAll = async () => { try { await cmsWebhooks.replayAllDlq(siteSlug); setMessage('Relance terminée.'); query.reload(); } catch (e) { setMessage(e instanceof Error ? e.message : 'Relance impossible.'); } };
  const act = async (item: DlqItem, action: 'replay' | 'delete') => { try { if (action === 'replay') await cmsWebhooks.replayDlq(siteSlug, item.id); else await cmsWebhooks.deleteDlq(siteSlug, item.id); query.reload(); } catch (e) { setMessage(e instanceof Error ? e.message : 'Action impossible.'); } };
  const items = query.data?.items ?? [];
  return <GlassSurface depth={2} style={{ padding: 16, gap: 10 }}><ThemedText type="smallBold">Dead Letter Queue</ThemedText><StudioBtn onPress={() => void replayAll()}><ThemedText>Tout rejouer</ThemedText></StudioBtn>{query.loading ? <ThemedText>Chargement…</ThemedText> : items.length ? items.map(item => <View key={item.id} style={{ gap: 4 }}><ThemedText type="smallBold">{item.webhook ?? item.target ?? item.id}</ThemedText><ThemedText>{item.status} • {item.attempts} tentative(s) • {item.error ?? item.lastError ?? 'Erreur inconnue'}</ThemedText><View style={{ flexDirection: 'row', gap: 8 }}><StudioBtn onPress={() => void act(item, 'replay')}><ThemedText>Rejouer</ThemedText></StudioBtn><StudioBtn variant="danger" onPress={() => void act(item, 'delete')}><ThemedText>Supprimer</ThemedText></StudioBtn></View></View>) : <ThemedText>Aucune livraison en échec (DLQ).</ThemedText>}{message ? <ThemedText>{message}</ThemedText> : null}</GlassSurface>;
}
