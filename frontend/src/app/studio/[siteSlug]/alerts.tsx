import { useLocalSearchParams } from 'expo-router';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { AlertsPanel } from '@/cms/studio/alerts-panel';
export default function AlertsScreen() { const { siteSlug } = useLocalSearchParams<{ siteSlug: string }>(); return <ScreenShell title="Alertes de santé"><AlertsPanel siteSlug={siteSlug} /></ScreenShell>; }
