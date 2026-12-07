import { useCallback } from 'react';
import { View } from 'react-native';
import { cmsCommunity } from '@/cms/api/cms-community-client';
import { useCmsQuery } from '@/cms/hooks/use-cms-query';
import { ThemedText } from '@/components/themed-text';
type Stats = Awaited<ReturnType<typeof cmsCommunity.publicFormStats>>;
export function FormStatsWidget({ siteSlug, uid, title }: { siteSlug: string; uid?: string; title?: string }) {
 const query=useCallback((_signal:AbortSignal)=>uid?cmsCommunity.publicFormStats(siteSlug,uid):Promise.resolve(null as unknown as Stats),[siteSlug,uid]);
 const result=useCmsQuery(query,`form-stats:${siteSlug}:${uid??''}`),data=result.data as Stats|undefined;
 return <View testID="form-stats-widget" style={{gap:6}}><ThemedText type="subtitle">{title||data?.name||'Participation'}</ThemedText><ThemedText>{data?.publishedSubmissions??0} participation(s)</ThemedText></View>;
}
