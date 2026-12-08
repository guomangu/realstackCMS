import { useLocalSearchParams } from 'expo-router';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { VaultPanel } from '@/cms/studio/vault-panel';
export default function VaultScreen() { const { siteSlug } = useLocalSearchParams<{ siteSlug: string }>(); return <ScreenShell title="Coffre sécurisé"><VaultPanel siteSlug={siteSlug} /></ScreenShell>; }
