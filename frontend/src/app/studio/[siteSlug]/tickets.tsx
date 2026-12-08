import { useLocalSearchParams } from 'expo-router';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { TicketsPanel } from '@/cms/studio/tickets-panel';
export default function TicketsScreen() { const { siteSlug } = useLocalSearchParams<{ siteSlug: string }>(); return <ScreenShell title="Tickets de support"><TicketsPanel siteSlug={siteSlug} /></ScreenShell>; }
