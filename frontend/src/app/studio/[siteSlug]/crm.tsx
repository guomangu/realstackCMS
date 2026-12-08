import { useLocalSearchParams } from 'expo-router';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { CrmPanel } from '@/cms/studio/crm-panel';
export default function CrmScreen() { const { siteSlug } = useLocalSearchParams<{ siteSlug: string }>(); return <ScreenShell title="CRM et newsletters"><CrmPanel siteSlug={siteSlug} /></ScreenShell>; }
