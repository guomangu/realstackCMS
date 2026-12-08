import { useLocalSearchParams } from 'expo-router';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { SubscriptionsPanel } from '@/cms/studio/subscriptions-panel';
export default function SubscriptionsScreen() { const { siteSlug } = useLocalSearchParams<{ siteSlug: string }>(); return <ScreenShell title="Abonnements"><SubscriptionsPanel siteSlug={siteSlug} /></ScreenShell>; }
