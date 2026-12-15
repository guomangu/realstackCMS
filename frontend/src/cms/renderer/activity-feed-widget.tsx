import { useEffect, useState } from 'react';
import { SiteLink as Link } from '@/components/site-link';
import { Pressable, View } from 'react-native';
import { cmsCommunity } from '@/cms/api/cms-community-client';
import { useTheme as useCmsTheme } from '@/hooks/use-theme';
import { ThemedText } from '@/components/themed-text';
type Activity = NonNullable<Awaited<ReturnType<typeof cmsCommunity.activity>>['items']>[number];
type Kind = 'all' | 'post' | 'wiki' | 'comment';
const filters: { kind: Kind; label: string }[] = [{ kind: 'all', label: 'Tout' }, { kind: 'post', label: 'Posts' }, { kind: 'wiki', label: 'Wiki' }, { kind: 'comment', label: 'Commentaires' }];
const labels = { post: 'Post', wiki: 'Wiki', comment: 'Commentaire' };
export function ActivityFeedWidget({ siteSlug, limit, title }: { siteSlug: string; limit?: number; title?: string }) {
 const theme=useCmsTheme(),[activeKind,setActiveKind]=useState<Kind>('all'),[items,setItems]=useState<Activity[]>([]),[error,setError]=useState(false);
 useEffect(()=>{let live=true;cmsCommunity.activity(siteSlug,{kind:activeKind==='all'?undefined:activeKind,limit}).then(result=>{if(live){setItems(result.items??[]);setError(false);}}).catch(()=>live&&setError(true));return()=>{live=false;};},[siteSlug,activeKind,limit]);
 return <View testID="activity-feed-widget" style={{gap:10,padding:12,borderWidth:1,borderRadius:10,backgroundColor:theme.surface,borderColor:theme.border}}><ThemedText type="subtitle">{title||'Activité récente'}</ThemedText><View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>{filters.map(filter=><Pressable key={filter.kind} accessibilityRole="button" onPress={()=>setActiveKind(filter.kind)} style={{padding:7,borderWidth:1,borderRadius:20,borderColor:theme.border,backgroundColor:activeKind===filter.kind?theme.border:theme.surface}}><ThemedText>{filter.label}</ThemedText></Pressable>)}</View>{error?<ThemedText>Activité indisponible.</ThemedText>:null}{items.map((item,index)=><View key={item.id??`${item.kind}-${index}`} style={{padding:10,borderWidth:1,borderRadius:8,borderColor:theme.border,gap:4}}><ThemedText>{labels[item.kind]}</ThemedText><Link href={`/s/${siteSlug}${item.url}` as never}><ThemedText type="smallBold">{item.title}</ThemedText></Link>{item.excerpt?<ThemedText>{item.excerpt}</ThemedText>:null}{item.author?<ThemedText>@{item.author}</ThemedText>:null}<ThemedText>♥ {item.likes??0}</ThemedText></View>)}</View>;
}
