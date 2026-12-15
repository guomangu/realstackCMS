import { useCallback } from 'react';
import { SiteLink as Link } from '@/components/site-link';
import { View } from 'react-native';
import { cmsCommunity } from '@/cms/api/cms-community-client';
import { useCmsQuery } from '@/cms/hooks/use-cms-query';
import { useTheme as useCmsTheme } from '@/hooks/use-theme';
import { ThemedText } from '@/components/themed-text';
type Navigation = Awaited<ReturnType<typeof cmsCommunity.navigation>>;
export function SiteNavWidget({ siteSlug, title, orientation }: { siteSlug: string; title?: string; orientation?: string }) {
 const theme=useCmsTheme(),query=useCallback((_signal:AbortSignal)=>cmsCommunity.navigation(siteSlug),[siteSlug]);
 const result=useCmsQuery(query,`site-navigation:${siteSlug}`),items=(result.data as Navigation|undefined)?.items??[];
 return <View testID="site-nav-widget" style={{gap:8,padding:10,borderWidth:1,borderRadius:8,borderColor:theme.border,backgroundColor:theme.surface}}>{title?<ThemedText type="subtitle">{title}</ThemedText>:null}<View style={{flexDirection:orientation==='vertical'?'column':'row',flexWrap:'wrap',gap:10}}>{items.map((item,index)=><Link key={`${item.href}-${index}`} href={item.href as never}><ThemedText>{item.label}</ThemedText></Link>)}</View></View>;
}
