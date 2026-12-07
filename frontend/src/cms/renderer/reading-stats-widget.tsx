import { useCallback } from 'react';
import { View } from 'react-native';
import { cmsCommunity } from '@/cms/api/cms-community-client';
import { useCmsQuery } from '@/cms/hooks/use-cms-query';
import { ThemedText } from '@/components/themed-text';
type Stats = Awaited<ReturnType<typeof cmsCommunity.docStats>>;
export function ReadingStatsWidget({ siteSlug, entityUid, slug, title }: { siteSlug: string; entityUid?: string; slug?: string; title?: string }) {
 const query=useCallback((_signal:AbortSignal)=>slug?cmsCommunity.docStats(siteSlug,entityUid??'wiki-page',slug):Promise.resolve(null as unknown as Stats),[siteSlug,entityUid,slug]);
 const result=useCmsQuery(query,`doc-stats:${siteSlug}:${entityUid??'wiki-page'}:${slug??''}`),stats=result.data as Stats|undefined;
 return <View testID="reading-stats-widget" style={{gap:6}}>{title?<ThemedText type="subtitle">{title}</ThemedText>:null}{stats?<ThemedText>{stats.readingMinutes??0} min de lecture · {stats.wordCount??0} mots · {stats.likes??0} réactions · {stats.commentsCount??0} commentaires</ThemedText>:<ThemedText>Statistiques de lecture indisponibles.</ThemedText>}</View>;
}
