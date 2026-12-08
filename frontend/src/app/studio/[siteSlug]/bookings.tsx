import { useLocalSearchParams } from 'expo-router';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { BookingsPanel } from '@/cms/studio/bookings-panel';
export default function BookingsScreen() { const { siteSlug } = useLocalSearchParams<{ siteSlug: string }>(); return <ScreenShell title="Réservations"><BookingsPanel siteSlug={siteSlug} /></ScreenShell>; }
