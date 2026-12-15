import { useEffect, useState } from 'react';
import { SiteLink as Link } from '@/components/site-link';
import { Pressable, View } from 'react-native';
import { cmsCommunity } from '@/cms/api/cms-community-client';
import { useTheme as useCmsTheme } from '@/hooks/use-theme';
import { ThemedText } from '@/components/themed-text';
type Tag = NonNullable<Awaited<ReturnType<typeof cmsCommunity.tags>>['items']>[number];
type Match = NonNullable<Awaited<ReturnType<typeof cmsCommunity.searchPublic>>['items']>[number];
export function TagCloudWidget({ siteSlug, limit, title }: { siteSlug: string; limit?: number; title?: string }) {
 const theme=useCmsTheme(),[items,setItems]=useState<Tag[]>([]),[active,setActive]=useState(''),[matches,setMatches]=useState<Match[]>([]),[error,setError]=useState(false);
 useEffect(()=>{let live=true;cmsCommunity.tags(siteSlug,limit).then(result=>live&&setItems(result.items??[])).catch(()=>live&&setError(true));return()=>{live=false;};},[siteSlug,limit]);
 useEffect(()=>{if(!active)return;let live=true;cmsCommunity.searchPublic(siteSlug,'',undefined,5,active).then(result=>live&&setMatches(result.items??[])).catch(()=>live&&setError(true));return()=>{live=false;};},[siteSlug,active]);
 return <View testID="tag-cloud-widget" style={{gap:10,padding:12,borderWidth:1,borderRadius:10,backgroundColor:theme.surface,borderColor:theme.border}}><ThemedText type="subtitle">{title||'Sujets populaires'}</ThemedText>{error?<ThemedText>Tags indisponibles.</ThemedText>:null}<View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{items.map(item=><Pressable key={item.tag} accessibilityRole="button" onPress={()=>setActive(item.tag)} style={{padding:8,borderWidth:1,borderRadius:20,borderColor:theme.border,backgroundColor:active===item.tag?theme.border:theme.surface}}><ThemedText>#{item.tag} ({item.count})</ThemedText></Pressable>)}</View>{active?<View style={{gap:6}}>{matches.map((doc,index)=><Link key={doc.id??doc.url??index} href={`/s/${siteSlug}${doc.url??'/'}` as never}><ThemedText>{doc.title??doc.name??doc.url}</ThemedText></Link>)}</View>:null}</View>;
}
