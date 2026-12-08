import { useLocalSearchParams } from 'expo-router';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { FlagsPanel } from '@/cms/studio/flags-panel';
export default function FlagsScreen() { const { siteSlug } = useLocalSearchParams<{ siteSlug: string }>(); return <ScreenShell title="Drapeaux"><FlagsPanel siteSlug={siteSlug} /></ScreenShell>; }
