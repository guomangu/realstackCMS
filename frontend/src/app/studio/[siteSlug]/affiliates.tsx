import { useLocalSearchParams } from 'expo-router';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { AffiliatesPanel } from '@/cms/studio/affiliates-panel';
export default function AffiliatesScreen() { const { siteSlug } = useLocalSearchParams<{ siteSlug: string }>(); return <ScreenShell title="Affiliés"><AffiliatesPanel siteSlug={siteSlug} /></ScreenShell>; }
