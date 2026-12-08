import { useLocalSearchParams } from 'expo-router';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { SurveysPanel } from '@/cms/studio/surveys-panel';
export default function SurveysScreen() { const { siteSlug } = useLocalSearchParams<{ siteSlug: string }>(); return <ScreenShell title="Sondages"><SurveysPanel siteSlug={siteSlug} /></ScreenShell>; }
