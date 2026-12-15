import { useEffect, useState } from 'react';
import { SiteLink as Link } from '@/components/site-link';
import { View } from 'react-native';
import { cmsCommunity } from '@/cms/api/cms-community-client';
import { useTheme as useCmsTheme } from '@/hooks/use-theme';
import { ThemedText } from '@/components/themed-text';
type Contributor = NonNullable<Awaited<ReturnType<typeof cmsCommunity.contributors>>['items']>[number];
export function ContributorsGridWidget({ siteSlug, limit, title }: { siteSlug: string; limit?: number; title?: string }) {
 const theme=useCmsTheme(),[items,setItems]=useState<Contributor[]>([]),[error,setError]=useState(false);
 useEffect(()=>{let active=true;cmsCommunity.contributors(siteSlug,limit).then(result=>{if(active){setItems(result.items??[]);setError(false);}}).catch(()=>active&&setError(true));return()=>{active=false;};},[siteSlug,limit]);
 const card=(item:Contributor)=><View style={{padding:10,borderWidth:1,borderRadius:8,borderColor:theme.border,backgroundColor:theme.surface,gap:4}}><ThemedText type="smallBold">@{item.displayName}</ThemedText><ThemedText>{item.postCount} articles · {item.wikiCount} wiki</ThemedText><ThemedText>♥ {item.totalLikes}</ThemedText></View>;
 return <View testID="contributors-grid-widget" style={{gap:10,padding:12,borderWidth:1,borderRadius:10,backgroundColor:theme.surface,borderColor:theme.border}}><ThemedText type="subtitle">{title||'Contributeurs'}</ThemedText>{error?<ThemedText>Contributeurs indisponibles.</ThemedText>:null}<View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{items.map((item,index)=>{const key=item.id??`${item.handle}-${index}`;return /^[a-zA-Z0-9_.-]{2,40}$/.test(item.handle)?<Link key={key} href={`/s/${siteSlug}/membre/${encodeURIComponent(item.handle)}` as never}>{card(item)}</Link>:<View key={key}>{card(item)}</View>;})}</View></View>;
}
