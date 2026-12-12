import { useEffect, useState } from 'react';
import { Image, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { publicMediaUrl } from './public-media-url';
import { useTheme } from '@/hooks/use-theme';
import { getPublicSocialFeed, SocialPost } from '@/cms/api/cms-social-client';
export function SocialFeedWidget({siteSlug,agentProps}:{siteSlug:string;agentProps?:Record<string,unknown>}) {
 const theme=useTheme(),[items,setItems]=useState<SocialPost[]>([]),[loadedSite,setLoadedSite]=useState(''),[error,setError]=useState('');
 useEffect(()=>{let active=true;getPublicSocialFeed(siteSlug).then(result=>{if(active){setItems(result.items??[]);setError('')}}).catch(()=>{if(active)setError('Fil social indisponible.')}).finally(()=>{if(active)setLoadedSite(siteSlug)});return()=>{active=false}},[siteSlug]);
 const loading=loadedSite!==siteSlug;
 return <View testID="social-feed-widget" style={{backgroundColor:theme.surface,padding:12,gap:8}} {...agentProps}><ThemedText type="subtitle">Fil social</ThemedText>{loading?<ThemedText>Chargement du fil…</ThemedText>:error?<ThemedText accessibilityRole="alert">{error}</ThemedText>:items.length?items.map(post=>{const imageUrl=publicMediaUrl(post.imageUrl);return <View key={post.id} style={{gap:6}}>{imageUrl?<Image source={{uri:imageUrl}} accessibilityLabel={post.body} style={{width:'100%',aspectRatio:1,borderRadius:8}}/>:null}<ThemedText>{post.body}</ThemedText></View>}):<ThemedText>Aucune publication récente.</ThemedText>}</View>;
}
