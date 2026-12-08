import { useLocalSearchParams } from 'expo-router';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { AutomationsPanel } from '@/cms/studio/automations-panel';
export default function AutomationsScreen() { const { siteSlug } = useLocalSearchParams<{ siteSlug: string }>(); return <ScreenShell title="Automatisations"><AutomationsPanel siteSlug={siteSlug} /></ScreenShell>; }
