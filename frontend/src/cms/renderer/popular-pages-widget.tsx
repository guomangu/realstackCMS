import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { getPublicPopularPages } from '@/cms/api/cms-analytics-client';
export function PopularPagesWidget({ siteSlug, limit = 5 }: { siteSlug: string; limit?: number }) {
 const [items,setItems]=useState<{path:string;views:number}[]>([]);
 useEffect(()=>{let active=true;getPublicPopularPages(siteSlug,limit).then(r=>active&&setItems(r.items??[])).catch(()=>{});return()=>{active=false;};},[siteSlug,limit]);
 return <View testID="popular-pages-widget" style={{gap:8}}><ThemedText type="subtitle">Pages populaires</ThemedText>{items.map(x=><ThemedText key={x.path}>{x.path} · {x.views}</ThemedText>)}</View>;
}
