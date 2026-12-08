import { useLocalSearchParams } from 'expo-router';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { ApiKeysPanel } from '@/cms/studio/apikeys-panel';
export default function ApiKeysScreen() { const { siteSlug } = useLocalSearchParams<{ siteSlug: string }>(); return <ScreenShell title="Clés API"><ApiKeysPanel siteSlug={siteSlug} /></ScreenShell>; }
