import { useLocalSearchParams } from 'expo-router';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { RoadmapPanel } from '@/cms/studio/roadmap-panel';
export default function RoadmapScreen() { const { siteSlug } = useLocalSearchParams<{ siteSlug: string }>(); return <ScreenShell title="Feuille de route"><RoadmapPanel siteSlug={siteSlug} /></ScreenShell>; }
