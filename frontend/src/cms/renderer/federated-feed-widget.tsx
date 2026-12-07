import { useEffect,useState } from 'react';
import { View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { listPublicFederatedFeed } from '@/cms/api/cms-connectors-client';
export function FederatedFeedWidget({siteSlug}:{siteSlug:string}) {
 const [items,I]=useState<{title:string;url:string;source?:string}[]>([]);
 useEffect(()=>{let active=true;listPublicFederatedFeed(siteSlug).then(r=>active&&I(r.items??[])).catch(()=>{});return()=>{active=false;};},[siteSlug]);
 return <View testID="federated-feed-widget" style={{gap:8}}><ThemedText type="subtitle">Flux fédéré</ThemedText>{items.map((x,i)=><ThemedText key={`${x.url}-${i}`}>{x.title}{x.source?` · ${x.source}`:''}</ThemedText>)}</View>;
}
