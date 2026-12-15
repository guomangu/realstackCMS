import { useCallback, useEffect, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SiteLink as Link } from '@/components/site-link';
import { ThemedText } from '@/components/themed-text';
import { ClientApiError } from '@/lib/api';
import { cmsSocialStories, type SocialStory } from '@/cms/api/cms-social-stories-client';
import { readVisitorJwt, VISITOR_SESSION_CHANGED_EVENT } from '@/cms/api/cms-social-interactions-client';
import { publicMediaUrl } from './public-media-url';
import { SocialStoryViewer } from './social-story-viewer';
import { SocialStoryComposer } from './social-story-composer';

export function SocialStoryTray({ siteSlug }: { siteSlug: string }) {
  const [jwt, setJwt] = useState(() => readVisitorJwt(siteSlug)), [items, setItems] = useState<SocialStory[]>([]);
  const [loading, setLoading] = useState(Boolean(jwt)), [error, setError] = useState(''), [index, setIndex] = useState<number | null>(null);
  useEffect(() => { const refresh = () => { const next = readVisitorJwt(siteSlug); setJwt(next); setLoading(Boolean(next)); setError(''); }; window.addEventListener(VISITOR_SESSION_CHANGED_EVENT, refresh); return () => window.removeEventListener(VISITOR_SESSION_CHANGED_EVENT, refresh); }, [siteSlug]);
  const reload = useCallback((signal?: AbortSignal) => { if (!jwt) return; setLoading(true); setError(''); void cmsSocialStories.list(siteSlug, jwt, signal).then(result => setItems(result.items ?? [])).catch(e => { if (!signal?.aborted) { setItems([]); setError(e instanceof ClientApiError && e.status === 401 ? 'Votre session a expiré. Reconnectez-vous pour voir les stories.' : 'Stories indisponibles. Réessayez dans un instant.'); } }).finally(() => { if (!signal?.aborted) setLoading(false); }); }, [siteSlug, jwt]);
  useEffect(() => { if (!jwt) return; const controller = new AbortController(), timer = setTimeout(() => reload(controller.signal), 0); return () => { clearTimeout(timer); controller.abort(); }; }, [jwt, reload]);
  const groups = useMemo(() => groupStories(items), [items]), flat = groups.flatMap(group => group.stories);
  const remove = (id: string) => { const next = flat.filter(item => item.id !== id); setItems(next); if (!next.length) setIndex(null); else setIndex(Math.min(index ?? 0, next.length - 1)); };
  return <View testID="social-story-tray" style={styles.tray}>
    <ThemedText type="subtitle">Stories</ThemedText>
    {jwt ? <SocialStoryComposer siteSlug={siteSlug} jwt={jwt} onPublished={() => { void reload(); }}/> : null}
    {!jwt ? <Link href={`/s/${siteSlug}/compte` as never}><ThemedText type="linkPrimary">Connectez-vous pour voir les stories</ThemedText></Link> : loading ? <ThemedText accessibilityRole="status">Chargement des stories…</ThemedText> : error ? <View style={styles.message}><ThemedText accessibilityRole="alert">{error}</ThemedText><Pressable accessibilityRole="button" onPress={() => reload()}><ThemedText>Réessayer</ThemedText></Pressable><Link href={`/s/${siteSlug}/compte` as never}><ThemedText type="linkPrimary">Se reconnecter</ThemedText></Link></View> : groups.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.list}>{groups.map(group => <Pressable key={group.author} accessibilityRole="button" accessibilityLabel={`Voir les stories de @${group.author}`} onPress={() => setIndex(flat.findIndex(item => item.id === group.stories[0]?.id))} style={styles.person}><View style={[styles.ring, group.unseen ? styles.unseen : styles.seen]}><Image source={{ uri: publicMediaUrl(group.stories[0]?.media) }} accessibilityLabel="" style={styles.avatar}/></View><ThemedText numberOfLines={1} style={styles.handle}>@{group.author}</ThemedText></Pressable>)}</ScrollView> : <ThemedText>Aucune story pour le moment.</ThemedText>}
    {index !== null && jwt ? <SocialStoryViewer siteSlug={siteSlug} jwt={jwt} stories={flat} index={index} onIndex={setIndex} onClose={() => { setIndex(null); reload(); }} onDeleted={remove}/> : null}
  </View>;
}
function groupStories(items: SocialStory[]) {
  const groups = new Map<string, SocialStory[]>();
  items.forEach(item => groups.set(item.author, [...(groups.get(item.author) ?? []), item]));
  return [...groups].map(([author, stories]) => ({ author, stories, unseen: stories.some(item => !item.seenByMe) })).sort((a, b) => Number(b.unseen) - Number(a.unseen));
}
const styles = StyleSheet.create({ tray: { width: '100%', gap: 12, padding: 14, borderRadius: 16, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e7e5e4' }, list: { gap: 14 }, person: { width: 72, alignItems: 'center', gap: 5 }, ring: { width: 64, height: 64, padding: 3, borderRadius: 32, borderWidth: 2 }, unseen: { borderColor: '#c13584' }, seen: { borderColor: '#d6d3d1' }, avatar: { width: '100%', height: '100%', borderRadius: 29, backgroundColor: '#e7e5e4' }, handle: { maxWidth: 72, fontSize: 12 }, message: { gap: 8 }, });
