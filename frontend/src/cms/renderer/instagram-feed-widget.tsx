import { useEffect, useState } from 'react';
import { Image, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { getPublicSocialFeed, SocialPost } from '@/cms/api/cms-social-client';
import { publicMediaUrl } from './public-media-url';
export function InstagramFeedWidget({siteSlug,agentProps}:{siteSlug:string;agentProps?:Record<string,unknown>}) {
 const [posts,setPosts]=useState<SocialPost[]>([]),[loadedSite,setLoadedSite]=useState(''),[error,setError]=useState('');
 useEffect(()=>{let active=true;getPublicSocialFeed(siteSlug).then(result=>{if(active){setPosts((result.items??[]).filter(post=>post.platform?.toLowerCase()==='instagram'));setError('')}}).catch(()=>{if(active)setError('Flux Instagram indisponible.')}).finally(()=>{if(active)setLoadedSite(siteSlug)});return()=>{active=false}},[siteSlug]);
 const loading=loadedSite!==siteSlug;
 return <View testID="instagram-feed-widget" style={{gap:10,padding:12}} {...agentProps}><ThemedText type="subtitle">Instagram</ThemedText>{loading?<ThemedText>Chargement Instagram…</ThemedText>:error?<ThemedText accessibilityRole="alert">{error}</ThemedText>:posts.length?posts.map(post=>{const imageUrl=publicMediaUrl(post.imageUrl);return <View key={post.id} style={{gap:6}}>{imageUrl?<Image source={{uri:imageUrl}} accessibilityLabel={post.body} style={{width:'100%',aspectRatio:1,borderRadius:8}}/>:null}<ThemedText>{post.body}</ThemedText></View>}):<ThemedText>Aucune publication Instagram récente.</ThemedText>}</View>;
}
