import { useState } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
export type IndexSource={uid:string;label:string;kind:'single'|'channel'|'structure'|'custom'};
const categories=['Toutes les entrées','Singles','Channels','Structures','Sources personnalisées'];
export function IndexSourcesPanel({sources,active,onSelect}:{sources:IndexSource[];active:string;onSelect:(source:string)=>void}) {
 const [filter,setFilter]=useState(categories[0]);
 const theme=useTheme(),{width}=useWindowDimensions(),mobile=width<760;
 const show=(source:IndexSource)=>filter==='Toutes les entrées'||filter==='Singles'&&source.kind==='single'||filter==='Channels'&&source.kind==='channel'||filter==='Structures'&&source.kind==='structure'||filter==='Sources personnalisées'&&source.kind==='custom';
 return <View accessibilityLabel="Sources des entrées" style={{width:mobile?'100%':210,padding:12,gap:8,borderRightWidth:mobile?0:1,borderBottomWidth:mobile?1:0,borderColor:theme.border,backgroundColor:theme.backgroundElement}}>{categories.map(category=><Pressable key={category} accessibilityRole="button" accessibilityState={{selected:filter===category}} onPress={()=>setFilter(category)}><ThemedText>{filter===category?'▾ ':'▸ '}{category}</ThemedText></Pressable>)}<View>{sources.filter(show).map(source=><Pressable key={source.uid} accessibilityRole="link" accessibilityState={{selected:active===source.uid}} onPress={()=>onSelect(source.uid)}><ThemedText>{active===source.uid?'● ':''}{source.label}</ThemedText></Pressable>)}{!sources.some(show)&&<ThemedText>Aucune source disponible</ThemedText>}</View></View>;
}
