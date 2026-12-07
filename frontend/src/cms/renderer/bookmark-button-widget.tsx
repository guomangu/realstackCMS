import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { cmsBookmarks } from '@/cms/api/cms-bookmarks-client';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { ThemedText } from '@/components/themed-text';

function visitorToken(siteSlug: string): string {
  try { return typeof window !== 'undefined' ? window.sessionStorage.getItem(`rs:visitor-jwt:${siteSlug}`) ?? '' : ''; }
  catch { return ''; }
}
export function BookmarkButtonWidget({ siteSlug, entityUid, docId, slug, docTitle, label }: {
  siteSlug: string; entityUid: string; docId: string; slug?: string; docTitle?: string; label?: string;
}) {
  const [jwt] = useState(() => visitorToken(siteSlug));
  const [saved, setSaved] = useState(false), [notice, setNotice] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!jwt) return;
    const controller = new AbortController();
    cmsBookmarks.list(siteSlug, jwt, controller.signal).then(result => {
      if (!controller.signal.aborted) setSaved(result.items.some(item => item.entityUid === entityUid && item.documentId === docId));
    }).catch(error => { if (!controller.signal.aborted) setNotice(error instanceof Error ? error.message : 'Impossible de charger le favori.'); });
    return () => controller.abort();
  }, [siteSlug, jwt, entityUid, docId]);
  const toggle = async () => {
    if (!jwt) { setNotice('Connectez-vous sur Mon compte pour enregistrer.'); return; }
    if (busy) return;
    setBusy(true); setNotice('');
    try {
      if (saved) await cmsBookmarks.remove(siteSlug, jwt, entityUid, docId);
      else await cmsBookmarks.save(siteSlug, jwt, { entityUid, documentId: docId, slug, title: docTitle });
      setSaved(!saved);
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Favori indisponible.'); }
    finally { setBusy(false); }
  };
  return <View style={{ gap: 4 }}>
    <StudioBtn testID="bookmark-button-widget" disabled={busy} accessibilityState={{ selected: saved }} onPress={() => void toggle()}>
      <ThemedText>{saved ? '✓ ' : '🔖 '}{label || (saved ? 'Enregistré' : 'Favori')}</ThemedText>
    </StudioBtn>
    {notice ? <ThemedText accessibilityRole="alert">{notice}</ThemedText> : null}
  </View>;
}
