import { useEffect, useState, useSyncExternalStore } from 'react';
import { ScrollView, View } from 'react-native';
import { Link } from 'expo-router';
import { cmsBookmarks, type CmsBookmark } from './api/cms-bookmarks-client';
import { cmsEndUserPortal, type PortalSubmission, type PortalUser } from './api/cms-enduser-portal-client';
import { FormField } from './studio/form-field';
import { StudioBtn } from './studio/studio-btn';
import { ThemedText } from '@/components/themed-text';
import { useSitePage } from './hooks/use-site-page';
import { PageRenderer } from './renderer/page-renderer';
import { NotificationFeedWidget } from './renderer/notification-feed-widget';
import { notifyVisitorSessionChanged } from './api/cms-social-interactions-client';

const storageKey = (slug: string) => `rs:visitor-jwt:${slug}`;
const bookmarkHref = (site: string, item: CmsBookmark) => item.url ?? `/s/${site}/${item.entityUid === 'post' ? 'posts' : item.entityUid === 'wiki-page' ? 'wiki' : item.entityUid}/${item.slug ?? item.documentId}`;
const subscribeToHydration = () => () => undefined;
const getHydrationSnapshot = () => true;
const getServerHydrationSnapshot = () => false;
export function EndUserPortalScreen({ siteSlug }: { siteSlug: string }) {
  const hydrated = useSyncExternalStore(subscribeToHydration, getHydrationSnapshot, getServerHydrationSnapshot);
  const [jwt, setJwt] = useState(() => typeof window === 'undefined' ? '' : sessionStorage.getItem(storageKey(siteSlug)) ?? '');
  const [register, setRegister] = useState(false);
  const [email, setEmail] = useState(''), [username, setUsername] = useState(''), [password, setPassword] = useState('');
  const [user, setUser] = useState<PortalUser | null>(null);
  const [items, setItems] = useState<PortalSubmission[]>([]), [bookmarks, setBookmarks] = useState<CmsBookmark[]>([]);
  const [edits, setEdits] = useState<Record<string, string>>({}), [message, setMessage] = useState('');
  const [profileName, setProfileName] = useState('');
  const [currentPassword, setCurrentPassword] = useState(''), [newPassword, setNewPassword] = useState('');
  const page = useSitePage(siteSlug, '/');

  // CMS clients route through requestJson, which consistently sends credentials: 'include'.
  const load = async (token: string) => {
    const [who, list, saved] = await Promise.all([
      cmsEndUserPortal.me(siteSlug, token), cmsEndUserPortal.mySubmissions(siteSlug, token),
      cmsBookmarks.list(siteSlug, token).catch(() => ({ items: [] })),
    ]);
    setUser(who.user); setProfileName(who.user.username ?? ''); setItems(list.items); setBookmarks(saved.items);
  };
  useEffect(() => {
    if (!jwt) return;
    const controller = new AbortController();
    Promise.all([cmsEndUserPortal.me(siteSlug, jwt, controller.signal), cmsEndUserPortal.mySubmissions(siteSlug, jwt, controller.signal), cmsBookmarks.list(siteSlug, jwt, controller.signal).catch(() => ({ items: [] }))])
      .then(([who, list, saved]) => { if (!controller.signal.aborted) { setUser(who.user); setProfileName(who.user.username ?? ''); setItems(list.items); setBookmarks(saved.items); } })
      .catch(error => { if (!controller.signal.aborted) setMessage(error instanceof Error ? error.message : 'Session indisponible.'); });
    return () => controller.abort();
  }, [jwt, siteSlug]);
  const authenticate = async () => {
    try {
      const result = register ? await cmsEndUserPortal.register(siteSlug, { email, username, password }) : await cmsEndUserPortal.login(siteSlug, { email, password });
      sessionStorage.setItem(storageKey(siteSlug), result.jwt); notifyVisitorSessionChanged(); setUser(result.user); setProfileName(result.user.username ?? ''); setJwt(result.jwt); setMessage('');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Connexion impossible.'); }
  };
  const saveProfile = async () => {
    try { const result = await cmsEndUserPortal.updateMe(siteSlug, jwt, { username: profileName.trim() }); setUser(result.user); setProfileName(result.user.username ?? ''); setMessage('Profil mis à jour.'); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Mise à jour du profil impossible.'); }
  };
  const savePassword = async () => {
    try { await cmsEndUserPortal.changePassword(siteSlug, jwt, { currentPassword, newPassword }); setCurrentPassword(''); setNewPassword(''); setMessage('Mot de passe mis à jour.'); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Mise à jour du mot de passe impossible.'); }
  };
  const logout = () => { sessionStorage.removeItem(storageKey(siteSlug)); notifyVisitorSessionChanged(); setJwt(''); setUser(null); setProfileName(''); setItems([]); setBookmarks([]); setPassword(''); };
  const removeBookmark = async (item: CmsBookmark) => {
    try { await cmsBookmarks.remove(siteSlug, jwt, item.entityUid, item.documentId); setBookmarks(list => list.filter(value => value.entityUid !== item.entityUid || value.documentId !== item.documentId)); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Impossible de retirer ce favori.'); }
  };
  const save = async (item: PortalSubmission) => {
    try { const data = JSON.parse(edits[item.id] ?? JSON.stringify(item.data)) as Record<string, unknown>; await cmsEndUserPortal.updateMySubmission(siteSlug, item.formUid, item.id, data, jwt); await load(jwt); setMessage('Modification enregistrée.'); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Vérifiez le JSON avant de modifier.'); }
  };
  return <ScrollView testID={hydrated ? 'visitor-portal-hydrated' : undefined} contentContainerStyle={{ gap: 16, padding: 16 }}>
    {page.data && !('redirect' in page.data) ? <PageRenderer rendered={page.data} /> : null}
    <ThemedText type="title">Mon compte visiteur</ThemedText>
    {jwt ? <View style={{ gap: 10 }}>
      <ThemedText>Connecté : {user?.email ?? email}</ThemedText>
      <FormField label="Pseudo public" value={profileName} onChangeText={setProfileName} />
      <StudioBtn onPress={() => void saveProfile()}><ThemedText>Mettre à jour le profil</ThemedText></StudioBtn>
      <View testID="visitor-password-form" style={{ gap: 8 }}><ThemedText type="subtitle">Changer mon mot de passe</ThemedText>
        <FormField label="Mot de passe actuel" value={currentPassword} onChangeText={setCurrentPassword} secureTextEntry />
        <FormField label="Nouveau mot de passe" value={newPassword} onChangeText={setNewPassword} secureTextEntry />
        <StudioBtn testID="visitor-password-submit" onPress={() => void savePassword()}><ThemedText>Mettre à jour le mot de passe</ThemedText></StudioBtn>
      </View>
      <NotificationFeedWidget siteSlug={siteSlug} handle={user?.username || user?.email?.split('@')[0]} token={jwt} />
      <ThemedText type="subtitle">Mes favoris</ThemedText>
      {bookmarks.map(item => <View key={`${item.entityUid}-${item.documentId}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Link href={bookmarkHref(siteSlug, item) as never}><ThemedText>{item.title ?? item.documentId}</ThemedText></Link>
        <StudioBtn onPress={() => void removeBookmark(item)}><ThemedText>Retirer</ThemedText></StudioBtn>
      </View>)}
      <StudioBtn onPress={logout}><ThemedText>Se déconnecter</ThemedText></StudioBtn><ThemedText type="subtitle">Mes soumissions</ThemedText>
      {items.map(item => <View key={item.id} style={{ gap: 6 }}><ThemedText>{item.formUid} • {item.moderationStatus ?? 'En traitement'}</ThemedText>
        <FormField label="Données (JSON)" value={edits[item.id] ?? JSON.stringify(item.data)} onChangeText={value => setEdits(current => ({ ...current, [item.id]: value }))} multiline />
        <StudioBtn onPress={() => void save(item)}><ThemedText>Enregistrer modification</ThemedText></StudioBtn>
      </View>)}
    </View> : <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}><StudioBtn onPress={() => setRegister(false)}><ThemedText>{register ? '' : '✓ '}Connexion visiteur</ThemedText></StudioBtn><StudioBtn onPress={() => setRegister(true)}><ThemedText>{register ? '✓ ' : ''}Créer un compte visiteur</ThemedText></StudioBtn></View>
      <FormField label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" />
      <FormField label="Nom d'utilisateur" value={username} onChangeText={setUsername} />
      <FormField label="Mot de passe" value={password} onChangeText={setPassword} secureTextEntry />
      <StudioBtn variant="primary" onPress={() => void authenticate()}><ThemedText>{register ? 'Créer mon compte' : 'Connexion'}</ThemedText></StudioBtn>
    </View>}
    {message ? <ThemedText accessibilityRole="alert">{message}</ThemedText> : null}
  </ScrollView>;
}
