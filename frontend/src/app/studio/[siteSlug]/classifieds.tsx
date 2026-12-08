import { useLocalSearchParams } from 'expo-router';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { ClassifiedsPanel } from '@/cms/studio/classifieds-panel';
export default function ClassifiedsScreen() { const { siteSlug } = useLocalSearchParams<{ siteSlug: string }>(); return <ScreenShell title="Petites annonces"><ClassifiedsPanel siteSlug={siteSlug} /></ScreenShell>; }
