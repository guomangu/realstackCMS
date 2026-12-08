import { useLocalSearchParams } from 'expo-router';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { SchedulerPanel } from '@/cms/studio/scheduler-panel';
export default function SchedulerScreen() { const { siteSlug } = useLocalSearchParams<{ siteSlug: string }>(); return <ScreenShell title="Calendrier éditorial"><SchedulerPanel siteSlug={siteSlug} /></ScreenShell>; }
