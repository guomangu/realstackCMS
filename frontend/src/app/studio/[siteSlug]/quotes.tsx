import { useLocalSearchParams } from 'expo-router';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { QuotesPanel } from '@/cms/studio/quotes-panel';
export default function QuotesScreen() { const { siteSlug } = useLocalSearchParams<{ siteSlug: string }>(); return <ScreenShell title="Devis"><QuotesPanel siteSlug={siteSlug} /></ScreenShell>; }
