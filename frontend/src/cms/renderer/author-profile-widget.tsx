import { useEffect, useState } from 'react';
import { Image } from 'expo-image';
import { Linking, Platform, Pressable, View } from 'react-native';
import { cmsCommunity } from '@/cms/api/cms-community-client';
import { ThemedText } from '@/components/themed-text';
import { publicMediaUrl } from './public-media-url';
type Profile = Awaited<ReturnType<typeof cmsCommunity.authorProfile>>;
export function AuthorProfileWidget({ siteSlug, handle, title }: { siteSlug: string; handle: string; title?: string }) {
 const [profile,setProfile]=useState<Profile|null>(null),[loading,setLoading]=useState(true);
 useEffect(()=>{let active=true;cmsCommunity.authorProfile(siteSlug,handle).then(value=>{if(active)setProfile(value);}).catch(()=>active&&setProfile(null)).finally(()=>active&&setLoading(false));return()=>{active=false;};},[siteSlug,handle]);
 return <View style={{gap:12,padding:12}}><ThemedText type="title">{title||`@${handle}`}</ThemedText>{loading?<ThemedText>Chargement du profil…</ThemedText>:profile?<><View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}><ThemedText>Contributions : {profile.totalDocuments}</ThemedText><ThemedText>J&apos;aime reçus : {profile.totalLikes}</ThemedText></View>{profile.items.map(item=>{const imageUrl=publicMediaUrl(item.imageUrl);return <PublicLink key={`${item.entityUid}-${item.id}`} href={`/s/${siteSlug}${item.url}`}><View style={{padding:12,borderWidth:1,borderRadius:8,gap:4}}>{imageUrl?<Image source={{uri:imageUrl}} accessibilityLabel={item.imageAlt||item.title||'Image du contenu'} style={{width:'100%',aspectRatio:1,borderRadius:8}} contentFit="cover"/>:null}<ThemedText type="smallBold">{item.title}</ThemedText><ThemedText>{item.excerpt}</ThemedText><ThemedText>👍 {item.likes}</ThemedText></View></PublicLink>})}</>:<ThemedText>Profil introuvable.</ThemedText>}</View>;
}
function PublicLink({href,children}:{href:string;children:React.ReactNode}) { return Platform.OS==='web'?<a href={href}>{children}</a>:<Pressable accessibilityRole="link" onPress={()=>void Linking.openURL(href)}>{children}</Pressable>; }
