import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { cmsCommunity } from '@/cms/api/cms-community-client';
import { useTheme as useCmsTheme } from '@/hooks/use-theme';
import { ThemedText } from '@/components/themed-text';
type Stats = Awaited<ReturnType<typeof cmsCommunity.communityStats>>;
const metrics: { key: keyof Stats; label: string }[] = [{key:'publishedPosts',label:'Publications'},{key:'publishedWikiPages',label:'Pages Wiki'},{key:'publishedComments',label:'Commentaires'},{key:'totalLikes',label:"J'aime"},{key:'contributorsCount',label:'Contributeurs'}];
export function CommunityStatsWidget({ siteSlug, title }: { siteSlug: string; title?: string }) {
 const theme=useCmsTheme(),[stats,setStats]=useState<Stats|null>(null),[error,setError]=useState(false);
 useEffect(()=>{let active=true;cmsCommunity.communityStats(siteSlug).then(value=>active&&setStats(value)).catch(()=>active&&setError(true));return()=>{active=false;};},[siteSlug]);
 return <View testID="community-stats-widget" style={{gap:10,padding:12,borderWidth:1,borderRadius:10,backgroundColor:theme.surface,borderColor:theme.border}}><ThemedText type="subtitle">{title||'Statistiques communauté'}</ThemedText>{error?<ThemedText>Statistiques indisponibles.</ThemedText>:null}<View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{metrics.map(metric=><View key={metric.key} style={{padding:10,borderWidth:1,borderRadius:8,borderColor:theme.border,backgroundColor:theme.surface}}><ThemedText>{metric.label}</ThemedText><ThemedText type="smallBold">{stats?.[metric.key]??0}</ThemedText></View>)}</View></View>;
}
