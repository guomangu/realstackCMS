import { useEffect, useState } from 'react';
import { Pressable } from 'react-native';
import { cmsEmail } from '@/cms/api/cms-email-client';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { FormField } from '@/cms/studio/form-field';
import { GlassSurface } from '@/components/glass-surface';
import { ThemedText } from '@/components/themed-text';
export default function SettingsScreen() {
  const [to, setTo] = useState(''); const [status, setStatus] = useState('');
  useEffect(() => { void cmsEmail.getConfig().then((c) => setStatus(c.enabled ? `E-mail actif (${c.provider})` : 'E-mail désactivé')).catch(() => setStatus('Configuration indisponible.')); }, []);
  return <ScreenShell title="Réglages"><GlassSurface><ThemedText>{status}</ThemedText><FormField label="Adresse de test" value={to} onChangeText={setTo} keyboardType="email-address" /><Pressable accessibilityRole="button" onPress={() => void cmsEmail.test(to).then(() => setStatus('E-mail de test envoyé.')).catch(() => setStatus('Envoi impossible.'))}><ThemedText>Envoyer un e-mail de test</ThemedText></Pressable></GlassSurface></ScreenShell>;
}
