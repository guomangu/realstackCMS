import { useEffect, useState } from 'react';
import { SiteLink as Link } from '@/components/site-link';
import { View } from 'react-native';
import { cmsCommunity } from '@/cms/api/cms-community-client';
import { useTheme as useCmsTheme } from '@/hooks/use-theme';
import { ThemedText } from '@/components/themed-text';
type TrendingItem = NonNullable<Awaited<ReturnType<typeof cmsCommunity.trendingFeed>>['items']>[number];
export function TrendingFeedWidget({ siteSlug, entityUid, limit, title }: { siteSlug: string; entityUid?: string; limit?: number; title?: string }) {
 const theme=useCmsTheme(),[items,setItems]=useState<TrendingItem[]>([]),[error,setError]=useState(false);
 useEffect(()=>{let active=true;cmsCommunity.trendingFeed(siteSlug,{entity:entityUid,limit}).then(result=>{if(active){setError(false);setItems(result.items??[]);}}).catch(()=>active&&setError(true));return()=>{active=false;};},[siteSlug,entityUid,limit]);
 return <View testID="trending-feed-widget" style={{gap:10,padding:12,borderWidth:1,borderRadius:10,backgroundColor:theme.surface,borderColor:theme.border}}><ThemedText type="subtitle">{title||'Tendances'}</ThemedText>{error?<ThemedText>Tendances indisponibles pour le moment.</ThemedText>:null}{items.map((item,index)=><View key={item.id||item.url||`rank-${index}`} style={{padding:10,borderWidth:1,borderRadius:8,borderColor:theme.border,gap:4}}>{item.pinned?<ThemedText>Épinglé</ThemedText>:null}<Link href={`/s/${siteSlug}${item.url}` as never}><ThemedText type="smallBold">{item.title}</ThemedText></Link>{item.excerpt?<ThemedText>{item.excerpt}</ThemedText>:null}{item.author?<ThemedText>@{item.author}</ThemedText>:null}<ThemedText>♥ {item.likes}</ThemedText></View>)}</View>;
}
