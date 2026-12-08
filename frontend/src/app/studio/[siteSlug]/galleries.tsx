import { useLocalSearchParams } from 'expo-router';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { GalleriesPanel } from '@/cms/studio/galleries-panel';
export default function GalleriesScreen() { const { siteSlug } = useLocalSearchParams<{ siteSlug: string }>(); return <ScreenShell title="Galeries"><GalleriesPanel siteSlug={siteSlug} /></ScreenShell>; }
