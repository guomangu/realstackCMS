import { useLocalSearchParams } from 'expo-router';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { ShortlinksPanel } from '@/cms/studio/shortlinks-panel';
export default function ShortlinksScreen() { const { siteSlug } = useLocalSearchParams<{ siteSlug: string }>(); return <ScreenShell title="Liens courts"><ShortlinksPanel siteSlug={siteSlug} /></ScreenShell>; }
