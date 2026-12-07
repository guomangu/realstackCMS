import { API_BASE_URL } from '@/cms/api/client-base';
import { cmsCommunity } from '@/cms/api/cms-community-client';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { ThemedText } from '@/components/themed-text';
export function MarkdownExportWidget({ siteSlug, entityUid, slug, label }: { siteSlug: string; entityUid: string; slug: string; label?: string }) {
 const openExport=()=>{if(!entityUid||!slug||typeof window==='undefined')return;const url=`${API_BASE_URL.replace(/\/$/,'')}${cmsCommunity.markdownUrl(siteSlug,entityUid,slug)}`;window.open(url,'_blank','noopener,noreferrer');};
 return <StudioBtn testID="markdown-export-widget" disabled={!entityUid||!slug} onPress={openExport}><ThemedText>⬇ {label||'Exporter en Markdown (.md)'}</ThemedText></StudioBtn>;
}
