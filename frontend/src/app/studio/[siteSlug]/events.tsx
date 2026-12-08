import { useLocalSearchParams } from 'expo-router';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { EventsPanel } from '@/cms/studio/events-panel';
export default function EventsScreen() { const { siteSlug } = useLocalSearchParams<{ siteSlug: string }>(); return <ScreenShell title="Événements"><EventsPanel siteSlug={siteSlug} /></ScreenShell>; }
