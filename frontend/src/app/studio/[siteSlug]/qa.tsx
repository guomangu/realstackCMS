import { useLocalSearchParams } from 'expo-router';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { QaPanel } from '@/cms/studio/qa-panel';
export default function QaScreen() { const { siteSlug } = useLocalSearchParams<{ siteSlug: string }>(); return <ScreenShell title="Forum Q&A"><QaPanel siteSlug={siteSlug} /></ScreenShell>; }
