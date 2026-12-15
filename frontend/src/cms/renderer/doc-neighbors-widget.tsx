import { useEffect, useState } from 'react';
import { SiteLink as Link } from '@/components/site-link';
import { View } from 'react-native';
import { cmsCommunity } from '@/cms/api/cms-community-client';
import { useTheme as useCmsTheme } from '@/hooks/use-theme';
import { ThemedText } from '@/components/themed-text';
type Neighbors = Awaited<ReturnType<typeof cmsCommunity.neighbors>>;
export function DocNeighborsWidget({ siteSlug, entityUid, slug, title }: { siteSlug: string; entityUid: string; slug: string; title?: string }) {
 const theme=useCmsTheme(),[items,setItems]=useState<Neighbors|null>(null),[error,setError]=useState(false);
 useEffect(()=>{let live=true;cmsCommunity.neighbors(siteSlug,entityUid,slug).then(value=>live&&setItems(value)).catch(()=>live&&setError(true));return()=>{live=false;};},[siteSlug,entityUid,slug]);
 return <View testID="doc-neighbors-widget" style={{gap:8,padding:10,borderWidth:1,borderRadius:8,borderColor:theme.border,backgroundColor:theme.surface}}>{title?<ThemedText type="subtitle">{title}</ThemedText>:null}{error?<ThemedText>Pages voisines indisponibles.</ThemedText>:null}<View style={{flexDirection:'row',justifyContent:'space-between',gap:12}}>{items?.prev?<Link href={`/s/${siteSlug}${items.prev.url}` as never}><ThemedText>← {items.prev.title}</ThemedText></Link>:<View />}{items?.next?<Link href={`/s/${siteSlug}${items.next.url}` as never}><ThemedText>{items.next.title} →</ThemedText></Link>:null}</View></View>;
}
