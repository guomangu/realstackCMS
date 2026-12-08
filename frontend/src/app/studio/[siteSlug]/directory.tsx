import { useLocalSearchParams } from 'expo-router';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { DirectoryPanel } from '@/cms/studio/directory-panel';
export default function DirectoryScreen() { const { siteSlug } = useLocalSearchParams<{ siteSlug: string }>(); return <ScreenShell title="Annuaire"><DirectoryPanel siteSlug={siteSlug} /></ScreenShell>; }
