import { useLocalSearchParams } from 'expo-router';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { GamificationPanel } from '@/cms/studio/gamification-panel';
export default function GamificationScreen() { const { siteSlug } = useLocalSearchParams<{ siteSlug: string }>(); return <ScreenShell title="Gamification"><GamificationPanel siteSlug={siteSlug} /></ScreenShell>; }
