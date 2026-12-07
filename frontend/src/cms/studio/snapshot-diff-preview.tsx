import { useState } from 'react';
import { View } from 'react-native';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { ThemedText } from '@/components/themed-text';
import { cmsAi } from '@/cms/api/cms-ai-client';
type Diff = Record<string, unknown>;
const entries = (value: unknown) => Array.isArray(value) ? value : Array.isArray((value as { items?: unknown[] } | null)?.items) ? (value as { items: unknown[] }).items : [];
const count = (value: unknown) => typeof value === 'number' ? value : Number((value as { count?: number } | null)?.count ?? entries(value).length);
export function SnapshotDiffPreview({ snapshotId }: { snapshotId: string }) {
  const [diff, setDiff] = useState<Diff | null>(null), [error, setError] = useState('');
  const preview = async () => { try { setDiff(await cmsAi.diffSnapshot(snapshotId)); setError(''); } catch (e) { setError(e instanceof Error ? e.message : 'Diff indisponible.'); } };
  const groups = (diff?.counts ?? diff?.summary ?? diff) as Diff | undefined;
  return <View style={{ gap: 6 }}><StudioBtn onPress={() => void preview()}><ThemedText>Prévisualiser le diff</ThemedText></StudioBtn>{error ? <ThemedText>{error}</ThemedText> : null}{diff && groups ? <><ThemedText>Créés : {count(groups.created)} • Modifiés : {count(groups.updated)} • Supprimés : {count(groups.deleted)}</ThemedText>{(['created', 'updated', 'deleted'] as const).flatMap(key => entries(diff[key]).slice(0, 4).map((item, index) => <ThemedText key={`${key}-${index}`}>{key}: {typeof item === 'string' ? item : JSON.stringify(item)}</ThemedText>))}</> : null}</View>;
}
