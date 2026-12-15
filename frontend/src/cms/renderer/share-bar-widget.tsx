import { useCallback, useState } from 'react';
import { SiteLink as Link } from '@/components/site-link';
import { Pressable, View } from 'react-native';
import { cmsCommunity } from '@/cms/api/cms-community-client';
import { useCmsQuery } from '@/cms/hooks/use-cms-query';
import { useTheme as useCmsTheme } from '@/hooks/use-theme';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { ThemedText } from '@/components/themed-text';
type Meta = Awaited<ReturnType<typeof cmsCommunity.shareMeta>>;
export function ShareBarWidget({ siteSlug, path, title, label }: { siteSlug: string; path?: string; title?: string; label?: string }) {
 const theme=useCmsTheme(),[copied,setCopied]=useState(false),query=useCallback((_signal:AbortSignal)=>cmsCommunity.shareMeta(siteSlug,path,title),[siteSlug,path,title]);
 const result=useCmsQuery(query,`share-meta:${siteSlug}:${path??''}:${title??''}`),meta=result.data as Meta|undefined;
 const cleanPath=normalizePath(path??(typeof window!=='undefined'?window.location.pathname:''),siteSlug),shareUrl=meta?.url??meta?.sharePath??`/s/${siteSlug}${cleanPath==='/'?'':cleanPath}`;
 const rss=meta?.rssUrl??meta?.feedXmlUrl??`/api/v1/render/${siteSlug}/feed.xml`,json=meta?.jsonFeedUrl??meta?.feedJsonUrl??`/api/v1/render/${siteSlug}/feed.json`;
 const copy=async()=>{try{await globalThis.navigator?.clipboard?.writeText(shareUrl);setCopied(true);}catch{setCopied(false);}};
 return <View testID="share-bar-widget" style={{flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:8,padding:8,backgroundColor:theme.surface,borderColor:theme.border}}><StudioBtn testID="share-copy-btn" onPress={()=>void copy()}><ThemedText>{label||'Copier le lien'}</ThemedText></StudioBtn>{copied?<ThemedText testID="share-copy-status">Lien copié !</ThemedText>:null}<Link href={rss as never} asChild><Pressable testID="share-feed-xml" accessibilityRole="link"><ThemedText>RSS</ThemedText></Pressable></Link><Link href={json as never} asChild><Pressable testID="share-feed-json" accessibilityRole="link"><ThemedText>JSON Feed</ThemedText></Pressable></Link></View>;
}
function normalizePath(path: string, siteSlug: string): string { const prefix=`/s/${siteSlug}`;let clean=path.split(/[?#]/)[0]||'/';if(clean.startsWith(prefix))clean=clean.slice(prefix.length)||'/';return clean.startsWith('/')?clean:`/${clean}`; }
