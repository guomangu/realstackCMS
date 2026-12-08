import { useLocalSearchParams } from 'expo-router';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { CommercePanel } from '@/cms/studio/commerce-panel';
export default function CommerceScreen() { const { siteSlug } = useLocalSearchParams<{ siteSlug: string }>(); return <ScreenShell title="Commerce"><CommercePanel siteSlug={siteSlug} /></ScreenShell>; }
