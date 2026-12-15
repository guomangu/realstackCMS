import { useEffect, useState, type ReactNode } from 'react';
import { SiteLink as Link } from '@/components/site-link';
import { Pressable, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { cmsSocialInteractions, readVisitorJwt, VISITOR_SESSION_CHANGED_EVENT, type FollowingPost } from '@/cms/api/cms-social-interactions-client';

type Row = Record<string, unknown>;
type Props = { siteSlug?: string; entityUid: string; general: ReactNode; renderRows: (rows: Row[]) => ReactNode };
const sessionError = (error: unknown) => typeof error === 'object' && error !== null && 'status' in error && error.status === 401;
const modeKey = (siteSlug?: string) => siteSlug ? `rs:social-feed-mode:${siteSlug}` : '';
function readMode(siteSlug?: string): 'for-you' | 'following' {
  try { return modeKey(siteSlug) && sessionStorage.getItem(modeKey(siteSlug)) === 'following' ? 'following' : 'for-you'; } catch { return 'for-you'; }
}
function saveMode(siteSlug: string | undefined, mode: 'for-you' | 'following') {
  try { if (modeKey(siteSlug)) sessionStorage.setItem(modeKey(siteSlug), mode); } catch { /* storage may be disabled */ }
}
const postRow = (item: FollowingPost): Row => ({ ...item.data, id: item.id, documentId: item.documentId ?? item.id,
  entityUid: item.entityUid, slug: item.slug, url: item.slug ? `/posts/${item.slug}` : '',
  title: item.data.title ?? item.data.name, body: item.data.body ?? item.data.excerpt,
  imageUrl: item.data.imageUrl ?? item.data.mediaUrl, imageAlt: item.data.imageAlt,
  likes: item.data.likes ?? 0, createdAt: item.createdAt });

export function CommunityTimelineWidget({ siteSlug, entityUid, general, renderRows }: Props) {
  const [modeState, setModeState] = useState(() => ({ siteSlug, value: readMode(siteSlug) }));
  const mode = modeState.siteSlug === siteSlug ? modeState.value : readMode(siteSlug);
  const [jwtState, setJwtState] = useState(() => ({ siteSlug, value: readVisitorJwt(siteSlug) }));
  const jwt = jwtState.siteSlug === siteSlug ? jwtState.value : readVisitorJwt(siteSlug);
  const [rows, setRows] = useState<Row[]>([]), [loading, setLoading] = useState(() => mode === 'following' && !!jwt), [error, setError] = useState('');
  const [authExpired, setAuthExpired] = useState(false);
  useEffect(() => { const refresh = () => { const value = readVisitorJwt(siteSlug); setJwtState({ siteSlug, value }); if (mode === 'following') setLoading(!!value); };
    if (typeof window === 'undefined') return;
    window.addEventListener(VISITOR_SESSION_CHANGED_EVENT, refresh);
    return () => window.removeEventListener(VISITOR_SESSION_CHANGED_EVENT, refresh);
  }, [siteSlug, mode]);
  useEffect(() => {
    if (mode !== 'following' || !siteSlug || !jwt) return;
    const controller = new AbortController();
    cmsSocialInteractions.followingFeed(siteSlug, entityUid, jwt, controller.signal).then(result => {
      if (!controller.signal.aborted) setRows((result.items ?? []).map(postRow));
    }).catch(reason => {
      if (!controller.signal.aborted) { setAuthExpired(sessionError(reason)); setError(sessionError(reason) ? '' : 'Le fil Abonnements est momentanément indisponible.'); }
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [mode, siteSlug, entityUid, jwt]);
  const selectMode = (value: 'for-you' | 'following') => {
    setModeState({ siteSlug, value }); saveMode(siteSlug, value); setRows([]); setError(''); setAuthExpired(false);
    setLoading(value === 'following' && !!jwt);
  };
  return <View testID="social-following-feed" style={{ gap: 8 }}>
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      <ModeButton id="for-you" label="Pour vous" selected={mode === 'for-you'} onPress={() => selectMode('for-you')} />
      <ModeButton id="following" label="Abonnements" selected={mode === 'following'} onPress={() => selectMode('following')} />
    </View>
      {mode === 'for-you' ? general : !jwt ? <LoginPrompt siteSlug={siteSlug} /> : loading ? <ThemedText>Chargement des abonnements…</ThemedText> : authExpired ? <AuthExpired siteSlug={siteSlug} /> : error ? <ThemedText accessibilityRole="alert">{error}</ThemedText> : rows.length ? rows.map(row => <View key={String(row.id)} testID={`social-following-post-${String(row.slug)}`}>{renderRows([row])}</View>) : <ThemedText>Aucune publication des comptes suivis.</ThemedText>}
  </View>;
}
function ModeButton({ id, label, selected, onPress }: { id: string; label: string; selected: boolean; onPress: () => void }) {
  return <Pressable testID={`social-feed-mode-${id}`} accessibilityRole="tab" accessibilityState={{ selected }} aria-selected={selected} tabIndex={selected ? 0 : -1} onPress={onPress} style={{ minHeight: 44, paddingHorizontal: 14, justifyContent: 'center', borderWidth: selected ? 2 : 1, borderColor: selected ? '#4945ff' : '#aaa', borderRadius: 8, backgroundColor: selected ? '#e9e8ff' : 'transparent' }}><ThemedText>{label}</ThemedText></Pressable>;
}
function LoginPrompt({ siteSlug }: { siteSlug?: string }) {
  const message = 'Connectez-vous pour voir les publications des comptes suivis.';
  return siteSlug ? <Link href={`/s/${siteSlug}/compte` as never}><ThemedText type="linkPrimary">{message}</ThemedText></Link> : <ThemedText>{message}</ThemedText>;
}
function AuthExpired({ siteSlug }: { siteSlug?: string }) {
  return <View style={{ gap: 4 }}><ThemedText accessibilityRole="alert">Votre session visiteur a expiré.</ThemedText>{siteSlug ? <Link href={`/s/${siteSlug}/compte` as never}><ThemedText type="linkPrimary">Reconnectez-vous pour consulter vos abonnements.</ThemedText></Link> : null}</View>;
}
