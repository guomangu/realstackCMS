import { useLocalSearchParams } from 'expo-router';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { KnowledgePanel } from '@/cms/studio/knowledge-panel';
export default function KnowledgeScreen() { const { siteSlug } = useLocalSearchParams<{ siteSlug: string }>(); return <ScreenShell title="Base de connaissances"><KnowledgePanel siteSlug={siteSlug} /></ScreenShell>; }
