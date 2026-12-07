import { useEffect, useState } from 'react';
import { Link } from 'expo-router';
import { View } from 'react-native';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { ThemedText } from '@/components/themed-text';
import { cmsCommunity } from '@/cms/api/cms-community-client';
type WikiPage = { slug: string; title: string };
type WikiGroup = { slug: string; name: string; items: WikiPage[] };
export function ReactionBarWidget({ siteSlug, entityUid, docId, count = 0, type = 'like' }: { siteSlug?: string; entityUid?: string; docId?: string; count?: number; type?: string }) {
 const [change,setChange]=useState(0),[liked,setLiked]=useState(false);
 const react=async()=>{if(!siteSlug||!entityUid||!docId)return;const delta=liked?-1:1;setLiked(!liked);setChange(n=>n+delta);try{const result=await cmsCommunity.reactDocument(siteSlug,entityUid,docId,type,delta), total=result.reactions?.[type]??(type==='like'?result.likes:undefined);if(typeof total==='number')setChange(total-count);}catch{setLiked(liked);setChange(n=>n-delta);}};
 return <StudioBtn accessibilityRole="button" accessibilityState={{selected:liked}} onPress={()=>void react()}><ThemedText>👍 J&apos;aime ({Math.max(0,count+change)})</ThemedText></StudioBtn>;
}
export function WikiTocWidget({ siteSlug }: { siteSlug: string }) {
 const [groups,setGroups]=useState<WikiGroup[]>([]);
 useEffect(()=>{let active=true;cmsCommunity.wikiToc(siteSlug).then(data=>active&&setGroups(data.sections??[])).catch(()=>setGroups([]));return()=>{active=false;};},[siteSlug]);
 return <View style={{gap:10}}>{groups.map(group=><View key={group.slug} style={{gap:6}}><ThemedText type="smallBold">{group.name}</ThemedText>{group.items.map(page=><Link key={page.slug} href={`/s/${siteSlug}/wiki/${page.slug}` as never} style={{paddingVertical:6}}><ThemedText>{page.title}</ThemedText></Link>)}</View>)}</View>;
}
