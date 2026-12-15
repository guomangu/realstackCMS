import { useEffect, useState } from 'react';
import { SiteLink as Link } from '@/components/site-link';
import { View } from 'react-native';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { ThemedText } from '@/components/themed-text';
import { cmsSocialInteractions, readVisitorJwt, VISITOR_SESSION_CHANGED_EVENT } from '@/cms/api/cms-social-interactions-client';

export function SocialLikeControl({ siteSlug, entityUid, documentId, initialCount = 0 }: { siteSlug: string; entityUid: string; documentId: string; initialCount?: number }) {
  const [jwt, setJwt] = useState<string | null>(() => readVisitorJwt(siteSlug));
  const [likes, setLikes] = useState(initialCount);
  const [liked, setLiked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const refresh = () => setJwt(readVisitorJwt(siteSlug));
    refresh();
    if (typeof window === 'undefined') return;
    window.addEventListener(VISITOR_SESSION_CHANGED_EVENT, refresh);
    return () => window.removeEventListener(VISITOR_SESSION_CHANGED_EVENT, refresh);
  }, [siteSlug]);

  useEffect(() => {
    let active = true;
    cmsSocialInteractions.postState(siteSlug, entityUid, documentId, jwt).then((state) => {
      if (active) { setLikes(state.likes); setLiked(state.likedByMe); }
    }).catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : 'Réaction indisponible.'); });
    return () => { active = false; };
  }, [siteSlug, entityUid, documentId, jwt]);

  const toggle = async () => {
    if (!jwt || busy) return;
    setBusy(true); setError('');
    try {
      const result = liked
        ? await cmsSocialInteractions.unlike(siteSlug, entityUid, documentId, jwt)
        : await cmsSocialInteractions.like(siteSlug, entityUid, documentId, jwt);
      setLikes(result.likes); setLiked(result.liked);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Réaction indisponible.');
    } finally { setBusy(false); }
  };

  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
    {jwt
      ? <StudioBtn testID={`social-like-${entityUid}-${documentId}`} disabled={busy} accessibilityLabel={liked ? `Retirer le J'aime (${likes})` : `J'aime (${likes})`} accessibilityState={{ selected: liked, busy }} onPress={() => void toggle()}><ThemedText>{busy ? 'Mise à jour…' : `${liked ? '✓ ' : ''}👍 J'aime (${likes})`}</ThemedText></StudioBtn>
      : <Link href={`/s/${siteSlug}/compte` as never}><ThemedText type="linkPrimary">Connectez-vous pour aimer ({likes})</ThemedText></Link>}
    {error ? <ThemedText accessibilityRole="alert">{error}</ThemedText> : null}
  </View>;
}
