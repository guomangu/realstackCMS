import { useLocalSearchParams } from 'expo-router';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { ConnectorsPanel } from '@/cms/studio/connectors-panel';
export default function ConnectorsScreen() { const { siteSlug } = useLocalSearchParams<{ siteSlug: string }>(); return <ScreenShell title="Connecteurs"><ConnectorsPanel siteSlug={siteSlug} /></ScreenShell>; }
