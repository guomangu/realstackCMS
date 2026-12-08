import { useLocalSearchParams } from 'expo-router';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { JobsPanel } from '@/cms/studio/jobs-panel';
export default function JobsScreen() { const { siteSlug } = useLocalSearchParams<{ siteSlug: string }>(); return <ScreenShell title="Tâches en arrière-plan"><JobsPanel siteSlug={siteSlug} /></ScreenShell>; }
