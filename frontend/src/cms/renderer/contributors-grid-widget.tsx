import { useEffect, useState } from 'react';
import { Link } from 'expo-router';
import { View } from 'react-native';
import { cmsCommunity } from '@/cms/api/cms-community-client';
import { useTheme as useCmsTheme } from '@/hooks/use-theme';
import { ThemedText } from '@/components/themed-text';
type Contributor = NonNullable<Awaited<ReturnType<typeof cmsCommunity.contributors>>['items']>[number];
export function ContributorsGridWidget({ siteSlug, limit, title }: { siteSlug: string; limit?: number; title?: string }) {
 const theme=useCmsTheme(),[items,setItems]=useState<Contributor[]>([]),[error,setError]=useState(false);
 useEffect(()=>{let active=true;cmsCommunity.contributors(siteSlug,limit).then(result=>{if(active){setItems(result.items??[]);setError(false);}}).catch(()=>active&&setError(true));return()=>{active=false;};},[siteSlug,limit]);
 return <View testID="contributors-grid-widget" style={{gap:10,padding:12,borderWidth:1,borderRadius:10,backgroundColor:theme.surface,borderColor:theme.border}}><ThemedText type="subtitle">{title||'Contributeurs'}</ThemedText>{error?<ThemedText>Contributeurs indisponibles.</ThemedText>:null}<View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{items.map((item,index)=><Link key={item.id??item.handle??index} href={`/s/${siteSlug}/membre/${encodeURIComponent(item.handle)}` as never} style={{padding:10,borderWidth:1,borderRadius:8,borderColor:theme.border,backgroundColor:theme.surface}}><ThemedText type="smallBold">@{item.displayName}</ThemedText><ThemedText>{item.postCount} articles · {item.wikiCount} wiki</ThemedText><ThemedText>♥ {item.totalLikes}</ThemedText></Link>)}</View></View>;
}
