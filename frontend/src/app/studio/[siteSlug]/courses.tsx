import { useLocalSearchParams } from 'expo-router';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { CoursesPanel } from '@/cms/studio/courses-panel';
export default function CoursesScreen() { const { siteSlug } = useLocalSearchParams<{ siteSlug: string }>(); return <ScreenShell title="Cours"><CoursesPanel siteSlug={siteSlug} /></ScreenShell>; }
