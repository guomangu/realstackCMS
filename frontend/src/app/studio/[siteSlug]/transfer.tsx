import { useState } from 'react';
import { Pressable } from 'react-native';
import { useStudioSiteSlug } from '@/cms/studio/use-studio-site-slug';
import { GlassSurface } from '@/components/glass-surface';
import { ThemedText } from '@/components/themed-text';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { cmsTransfer } from '@/cms/api/cms-transfer-client';
export default function TransferScreen() {
  const slug = useStudioSiteSlug(); const [message, setMessage] = useState('');
  const run = async () => { try { const bundle = await cmsTransfer.export(slug); setMessage(`Export prêt (${bundle.version})`); } catch { setMessage('Export indisponible.'); } };
  return <ScreenShell title="Transfert de données"><GlassSurface><ThemedText>Exportez ou importez les données du site.</ThemedText><Pressable accessibilityRole="button" onPress={() => void run()}><ThemedText>Exporter les données</ThemedText></Pressable><ThemedText>{message}</ThemedText></GlassSurface></ScreenShell>;
}
