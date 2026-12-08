import { useCallback, useState } from 'react';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { Pressable, View } from 'react-native';
import { FormField } from '@/cms/studio/form-field';
import { ChoiceRow } from '@/cms/studio/choice-row';
import { GlassSurface } from '@/components/glass-surface';
import { ThemedText } from '@/components/themed-text';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { useCmsQuery } from '@/cms/hooks/use-cms-query';
import { cmsEmail } from '@/cms/api/cms-email-client';
import { cmsAuth } from '@/cms/api/cms-auth-client';
import { useStudioSiteSlug } from '@/cms/studio/use-studio-site-slug';
import { SiteCloneCard } from '@/cms/studio/site-clone-card';
import { useTheme } from '@/hooks/use-theme';
export default function SettingsScreen() {
const slug = useStudioSiteSlug();
const palette = useTheme();
const [section, setSection] = useState('Système');
const [from, setFrom] = useState(''); const [provider, setProvider] = useState(''); const [testTo, setTestTo] = useState('');
  const [displayName, setDisplayName] = useState(''); const [locale, setLocale] = useState('fr'); const [theme, setTheme] = useState('system');
  const [currentPassword, setCurrent] = useState(''); const [newPassword, setNew] = useState(''); const [message, setMessage] = useState('');
  const config = useCmsQuery(useCallback((signal: AbortSignal) => cmsEmail.getConfig(signal), []), 'admin:email-config');
  const sessions = useCmsQuery(useCallback((signal: AbortSignal) => cmsAuth.sessions(signal), []), 'auth:sessions');
  const profile = useCmsQuery(useCallback((signal: AbortSignal) => cmsAuth.me(signal), []), 'auth:me');
  const emailConfig = config.data;
  const saveEmail = async () => { await cmsEmail.setConfig({ provider: provider || emailConfig?.provider || 'smtp', from: from || emailConfig?.from || '', enabled: true }); config.reload(); setMessage('Configuration enregistrée.'); };
  const saveProfile = async () => { await cmsAuth.updateProfile({ displayName, preferredLocale: locale, preferredTheme: theme }); profile.reload(); setMessage('Profil mis à jour.'); };
  const changePassword = async () => { await cmsAuth.changePassword({ currentPassword, newPassword }); setCurrent(''); setNew(''); setMessage('Mot de passe modifié.'); };
  return <ScreenShell title="Réglages du studio"><View style={{flexDirection:'row',flexWrap:'wrap',gap:12}}>{[['⚙','Système'],['▦','Contenu & Modélisation'],['✦','Outils IA & Canaux']].map(([icon,name])=><Pressable accessibilityRole="button" accessibilityLabel={name} accessibilityState={{selected:section===name}} key={name} onPress={()=>setSection(name)} style={{padding:18,minWidth:160,borderWidth:1,borderColor:palette.border,borderRadius:10,backgroundColor:section===name?palette.backgroundSelected:palette.backgroundElement}}><ThemedText>{icon}  {name}</ThemedText></Pressable>)}</View><ThemedText type="subtitle">{section} · Général & e-mail</ThemedText><GlassSurface><ThemedText type="smallBold">E-mail</ThemedText><FormField label="Fournisseur" value={provider || emailConfig?.provider || ''} onChangeText={setProvider} /><FormField label="Adresse expéditeur" value={from || emailConfig?.from || ''} onChangeText={setFrom} /><StudioBtn onPress={() => void saveEmail()}><ThemedText>Enregistrer la configuration e-mail</ThemedText></StudioBtn><FormField label="Envoyer un e-mail de test à" value={testTo} onChangeText={setTestTo} keyboardType="email-address" /><StudioBtn onPress={() => void cmsEmail.test(testTo).then(() => setMessage('E-mail de test envoyé.'))}><ThemedText>Tester l’envoi</ThemedText></StudioBtn></GlassSurface>
    <GlassSurface><ThemedText type="smallBold">Profil utilisateur</ThemedText><FormField label="Nom affiché" value={displayName || profile.data?.user?.displayName || ''} onChangeText={setDisplayName} /><FormField label="Langue préférée" value={locale} onChangeText={setLocale} /><ChoiceRow options={['system', 'light', 'dark']} selected={theme} onSelect={setTheme} /><StudioBtn onPress={() => void saveProfile()}><ThemedText>Enregistrer le profil</ThemedText></StudioBtn><FormField label="Mot de passe actuel" value={currentPassword} onChangeText={setCurrent} secureTextEntry /><FormField label="Nouveau mot de passe" value={newPassword} onChangeText={setNew} secureTextEntry /><StudioBtn onPress={() => void changePassword()}><ThemedText>Changer le mot de passe</ThemedText></StudioBtn></GlassSurface>
    <GlassSurface><ThemedText type="smallBold">Sessions actives</ThemedText>{(sessions.data?.items ?? []).map((session) => <View key={session.id}><ThemedText>{session.createdAt} · {session.current ? 'Cet appareil' : 'Autre appareil'}</ThemedText><StudioBtn onPress={() => void cmsAuth.revokeSession(session.id).then(sessions.reload)}><ThemedText>Déconnecter</ThemedText></StudioBtn></View>)}<StudioBtn onPress={() => void cmsAuth.revokeOtherSessions().then(sessions.reload)}><ThemedText>Déconnecter les autres appareils</ThemedText></StudioBtn></GlassSurface>
    {slug ? <GlassSurface><SiteCloneCard siteSlug={slug}/></GlassSurface> : null}
    {message ? <ThemedText>{message}</ThemedText> : null}
  </ScreenShell>;
}
