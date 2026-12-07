import { useState } from 'react';
import { View } from 'react-native';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { ThemedText } from '@/components/themed-text';
import { cmsAi } from '@/cms/api/cms-ai-client';
type Diff = Record<string, unknown>;
type DiffEntry = { action: string; section: string; uid: string };
export function SnapshotDiffPreview({ snapshotId }: { snapshotId: string }) {
  const [diff, setDiff] = useState<Diff | null>(null), [error, setError] = useState('');
  const preview = async () => { try { setDiff(await cmsAi.diffSnapshot(snapshotId)); setError(''); } catch (e) { setError(e instanceof Error ? e.message : 'Diff indisponible.'); } };
  const report = (diff?.diff ?? diff) as Diff | null, summary = report?.summary as Diff | undefined;
  const entries = Array.isArray(report?.entries) ? report.entries as DiffEntry[] : [];
  return <View style={{ gap: 6 }}><StudioBtn onPress={() => void preview()}><ThemedText>Prévisualiser le diff</ThemedText></StudioBtn>{error ? <ThemedText>{error}</ThemedText> : null}{summary ? <><ThemedText>Créés : {Number(summary.create ?? 0)} • Modifiés : {Number(summary.update ?? 0)} • Supprimés : {Number(summary.delete ?? 0)}</ThemedText>{entries.slice(0, 12).map((item, index) => <ThemedText key={`${item.section}-${item.uid}-${index}`}>{item.action}: {item.section}/{item.uid}</ThemedText>)}</> : null}</View>;
}
