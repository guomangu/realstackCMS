import { useLocalSearchParams } from 'expo-router';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { FundraisersPanel } from '@/cms/studio/fundraisers-panel';
export default function FundraisersScreen() { const { siteSlug } = useLocalSearchParams<{ siteSlug: string }>(); return <ScreenShell title="Collectes"><FundraisersPanel siteSlug={siteSlug} /></ScreenShell>; }
