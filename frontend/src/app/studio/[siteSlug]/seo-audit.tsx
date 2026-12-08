import { useLocalSearchParams } from 'expo-router';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { SeoAuditPanel } from '@/cms/studio/seoaudit-panel';
export default function SeoAuditScreen() { const { siteSlug } = useLocalSearchParams<{ siteSlug: string }>(); return <ScreenShell title="Audit SEO"><SeoAuditPanel siteSlug={siteSlug} /></ScreenShell>; }
