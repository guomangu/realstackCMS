import { useEffect, useState } from 'react';
import { SiteLink as Link } from '@/components/site-link';
import { View } from 'react-native';
import { cmsCommunity } from '@/cms/api/cms-community-client';
import { ThemedText } from '@/components/themed-text';
type Backlink = { id: string; title: string; url: string; excerpt?: string };
export function WikiBacklinksWidget({ siteSlug, slug, entityUid, title }: { siteSlug: string; slug: string; entityUid?: string; title?: string }) {
 const [items,setItems]=useState<Backlink[]>([]),[count,setCount]=useState(0),[loading,setLoading]=useState(true);
 useEffect(()=>{let active=true;cmsCommunity.wikiBacklinks(siteSlug,slug,entityUid).then(result=>{if(active){setItems(result.items??[]);setCount(result.total??result.items?.length??0);}}).catch(()=>active&&setItems([])).finally(()=>active&&setLoading(false));return()=>{active=false;};},[siteSlug,slug,entityUid]);
 return <View style={{gap:8}}><View style={{flexDirection:'row',alignItems:'center',gap:8}}><ThemedText type="subtitle">{title||'Pages liées (rétroliens)'}</ThemedText><View style={{paddingHorizontal:9,paddingVertical:3,borderRadius:999,borderWidth:1}}><ThemedText>{count}</ThemedText></View></View>{loading?<ThemedText>Chargement des rétroliens…</ThemedText>:items.length?items.map(item=><Link key={item.id} href={`/s/${siteSlug}${item.url}` as never}><View style={{padding:10,borderWidth:1,borderRadius:8,gap:3}}><ThemedText type="smallBold">{item.title}</ThemedText>{item.excerpt?<ThemedText>{item.excerpt}</ThemedText>:null}</View></Link>):<ThemedText>Aucune page liée pour le moment.</ThemedText>}</View>;
}
