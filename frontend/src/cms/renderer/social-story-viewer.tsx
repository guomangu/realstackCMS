import { useCallback, useEffect, useRef, useState } from 'react';
import { Image, Modal, Pressable, StyleSheet, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { cmsSocialStories, resolveSocialStoryMediaUrl, type SocialStory } from '@/cms/api/cms-social-stories-client';

export function SocialStoryViewer({ siteSlug, jwt, stories, index, onIndex, onClose, onDeleted }: Props) {
  const [busy, setBusy] = useState(false), [failure, setFailure] = useState<ViewerFailure | null>(null);
  const story = stories[index];
  const storyId = story?.id;
  const storyFailure = story && failure?.storyId === story.id ? failure : null, error = storyFailure?.message ?? '';
  const go = useCallback((next: number) => next < 0 ? onIndex(0) : next >= stories.length ? onClose() : onIndex(next), [stories.length, onClose, onIndex]);
  const advance = useCallback(() => go(index + 1), [go, index]);
  useEffect(() => { if (!storyId || !jwt) return; void cmsSocialStories.markSeen(siteSlug, storyId, jwt).catch(() => undefined); }, [siteSlug, jwt, storyId]);
  useEffect(() => {
    const key = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); else if (event.key === 'ArrowRight') go(index + 1); else if (event.key === 'ArrowLeft') go(index - 1); };
    window.addEventListener('keydown', key, true); return () => window.removeEventListener('keydown', key, true);
  }, [go, index, onClose]);
  useEffect(() => {
    if (!storyId || !story) return;
    const expiresAt = Date.parse(story.expiresAt), remaining = expiresAt - Date.now();
    if (!Number.isFinite(expiresAt) || remaining <= 0) { onClose(); return; }
    const timer = setTimeout(onClose, remaining);
    return () => clearTimeout(timer);
  }, [storyId, story?.expiresAt, onClose]);
  if (!story) return null;
  const remove = async () => { if (!jwt || busy) return; setBusy(true); setFailure(null); try { await cmsSocialStories.remove(siteSlug, story.id, jwt); onDeleted(story.id); } catch (e) { setFailure({ storyId: story.id, kind: 'delete', message: e instanceof Error ? e.message : 'Suppression impossible.' }); } finally { setBusy(false); } };
  const mediaUrl = resolveSocialStoryMediaUrl(siteSlug, story.id, story.media);
  return <Modal visible transparent animationType="none" accessibilityLabel={`Story de @${story.author}`} onRequestClose={onClose}><View style={styles.overlay}><View style={styles.viewer}>
    <StoryProgress key={story.id} onComplete={advance}/>
    <View style={styles.top}><ThemedText style={styles.name}>@{story.author}</ThemedText><Pressable accessibilityRole="button" accessibilityLabel="Fermer la story" onPress={onClose}><ThemedText style={styles.action}>Fermer ×</ThemedText></Pressable></View>
    {mediaUrl ? <Image source={{ uri: mediaUrl }} accessibilityLabel={story.altText || `Story de @${story.author}`} onError={() => setFailure({ storyId: story.id, kind: 'media', message: 'Cette photo de story n’est plus disponible.' })} resizeMode="contain" style={styles.image}/> : <View style={[styles.image, styles.missing]}><ThemedText accessibilityRole="alert" style={styles.action}>Cette photo de story n’est plus disponible.</ThemedText><Pressable accessibilityRole="button" accessibilityLabel="Fermer la story expirée" onPress={onClose}><ThemedText style={styles.action}>Fermer la story</ThemedText></Pressable></View>}
    {storyFailure?.kind === 'media' ? <Pressable accessibilityRole="button" accessibilityLabel="Fermer la story expirée" onPress={onClose}><ThemedText style={styles.action}>Fermer la story</ThemedText></Pressable> : null}
    {story.caption ? <ThemedText accessibilityLabel="Légende de la story" style={styles.caption}>{story.caption}</ThemedText> : null}
    <View style={styles.controls}><Pressable accessibilityRole="button" accessibilityLabel="Story précédente" onPress={() => go(index - 1)}><ThemedText style={styles.action}>Précédente</ThemedText></Pressable><Pressable accessibilityRole="button" accessibilityLabel="Story suivante" onPress={() => go(index + 1)}><ThemedText style={styles.action}>Suivante</ThemedText></Pressable>{story.isOwn ? <Pressable accessibilityRole="button" disabled={busy} onPress={() => void remove()}><ThemedText style={styles.action}>{busy ? 'Suppression…' : 'Supprimer'}</ThemedText></Pressable> : null}</View>
    {error ? <ThemedText accessibilityRole="alert" style={styles.error}>{error}</ThemedText> : null}
  </View></View></Modal>;
}
type ViewerFailure = { storyId: string; kind: 'media' | 'delete'; message: string };
type Props = { siteSlug: string; jwt: string; stories: SocialStory[]; index: number; onIndex: (index: number) => void; onClose: () => void; onDeleted: (id: string) => void };
function StoryProgress({ onComplete }: { onComplete: () => void }) {
  const [progress, setProgress] = useState(0), [paused, setPaused] = useState(false), progressRef = useRef(0);
  useEffect(() => {
    if (paused) return;
    const started = Date.now() - progressRef.current * 5000;
    const timer = setInterval(() => {
      const value = Math.min(1, (Date.now() - started) / 5000);
      progressRef.current = value; setProgress(value);
      if (value >= 1) onComplete();
    }, 80);
    return () => clearInterval(timer);
  }, [onComplete, paused]);
  return <View style={styles.progressRow}>
    <View accessibilityRole="progressbar" accessibilityLabel="Progression de la story" accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }} style={styles.progress}><View style={[styles.fill, { width: `${progress * 100}%` }]}/></View>
    <Pressable accessibilityRole="button" accessibilityLabel={paused ? 'Reprendre la lecture automatique' : 'Mettre en pause la lecture automatique'} onPress={() => setPaused(value => !value)}><ThemedText style={styles.action}>{paused ? 'Reprendre' : 'Pause'}</ThemedText></Pressable>
  </View>;
}
const styles = StyleSheet.create({ overlay: { flex: 1, backgroundColor: '#111', alignItems: 'center', justifyContent: 'center' }, viewer: { width: '100%', maxWidth: 480, height: '100%', maxHeight: 900, padding: 14, gap: 12, backgroundColor: '#171717' }, progressRow: { flexDirection: 'row', alignItems: 'center', gap: 8 }, progress: { flex: 1, height: 3, backgroundColor: '#ffffff55', borderRadius: 3 }, fill: { height: 3, backgroundColor: '#fff', borderRadius: 3 }, top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, name: { color: '#fff', fontWeight: '700' }, image: { flex: 1, width: '100%', backgroundColor: '#090909', borderRadius: 12 }, missing: { alignItems: 'center', justifyContent: 'center' }, caption: { color: '#fff', paddingHorizontal: 10 }, controls: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap' }, action: { color: '#fff', padding: 10, fontWeight: '700' }, error: { color: '#fecaca' } });
