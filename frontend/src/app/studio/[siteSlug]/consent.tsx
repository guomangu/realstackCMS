import { useEffect, useState } from 'react';
import { TextInput } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { ThemedText } from '@/components/themed-text';
import { GlassSurface } from '@/components/glass-surface';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { ConsentSettings, getAdminConsentSettings, updateAdminConsentSettings } from '@/cms/api/cms-consent-client';
export default function ConsentScreen() {
  const { siteSlug } = useLocalSearchParams<{ siteSlug: string }>();
  const [data, setData] = useState<ConsentSettings>({ enabled: true }); const [message, setMessage] = useState('');
  useEffect(() => { getAdminConsentSettings(siteSlug).then(setData).catch(() => {}); }, [siteSlug]);
  return <ScreenShell title="Gestion du consentement"><GlassSurface><TextInput value={message || data.message || ''} onChangeText={setMessage} placeholder="Message de consentement"/><StudioBtn onPress={() => void updateAdminConsentSettings(siteSlug, { ...data, message: message || data.message, enabled: true }).then(setData)}><ThemedText>Enregistrer les préférences</ThemedText></StudioBtn></GlassSurface><ThemedText>État : {data.enabled ? 'activé' : 'désactivé'} · Catégories : {data.categories?.join(', ') ?? 'essentielles'}</ThemedText></ScreenShell>;
}
