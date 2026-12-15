import { SiteLink as Link } from '@/components/site-link';
import { View } from 'react-native';
import { useTheme as useCmsTheme } from '@/hooks/use-theme';
import { ThemedText } from '@/components/themed-text';
export function BreadcrumbsWidget({ siteSlug, path, title }: { siteSlug: string; path?: string; title?: string }) {
 const theme=useCmsTheme();let current=path??(typeof window!=='undefined'?window.location.pathname:'');
 const prefix=`/s/${siteSlug}`;if(current.startsWith(prefix))current=current.slice(prefix.length);const segments=current.split('/').filter(Boolean);
 const crumbs=[{label:'Accueil',href:prefix},...segments.map((segment,index)=>({label:decodeSegment(segment),href:`${prefix}/${segments.slice(0,index+1).map(encodeURIComponent).join('/')}`}))];
 return <View testID="breadcrumbs-bar" accessibilityRole={'navigation' as never} accessibilityLabel={title||'Fil d’Ariane'} style={{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:6,padding:8,borderRadius:8,backgroundColor:theme.surface,borderColor:theme.border}}>{crumbs.map((crumb,index)=><View key={crumb.href} style={{flexDirection:'row',alignItems:'center',gap:6}}>{index?<ThemedText>/</ThemedText>:null}<Link href={crumb.href as never}><ThemedText>{crumb.label}</ThemedText></Link></View>)}</View>;
}
function decodeSegment(segment: string): string { try { return decodeURIComponent(segment).replace(/[-_]/g,' '); } catch { return segment; } }
