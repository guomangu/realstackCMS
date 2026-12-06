import { useState } from 'react';
import { View } from 'react-native';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { cmsAdmin } from '../api/cms-admin-client';
import { GlassSurface } from '@/components/glass-surface';
import { ThemedText } from '@/components/themed-text';
type Token = { id: string; name?: string; prefix?: string; kind?: string; expiresAt?: string | null };
export function TokenListPanel({ items, onChanged }: { items: unknown[]; onChanged: () => void }) {
  const [error, setError] = useState('');
  const run = async (task: () => Promise<unknown>) => { try { await task(); setError(''); onChanged(); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Action sur le jeton impossible.'); } };
  return <GlassSurface><ThemedText type="smallBold">Jetons existants ({items.length})</ThemedText>{error ? <ThemedText accessibilityRole="alert">{error}</ThemedText> : null}{items.map((raw) => { const token = raw as Token; return <View key={token.id}><ThemedText>{token.name ?? token.id} · {token.kind ?? 'api'} · {token.prefix ?? '—'} · {token.expiresAt ?? 'sans expiration'}</ThemedText><View style={{ flexDirection: 'row', gap: 12 }}><StudioBtn onPress={() => void run(() => cmsAdmin.regenerateToken(token.id))}><ThemedText>Régénérer</ThemedText></StudioBtn><StudioBtn onPress={() => void run(() => cmsAdmin.deleteToken(token.id))}><ThemedText>Révoquer</ThemedText></StudioBtn></View></View>; })}</GlassSurface>;
}
