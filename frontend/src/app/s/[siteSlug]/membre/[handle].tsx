import { useLocalSearchParams } from 'expo-router';
import { SiteLink as Link } from '@/components/site-link';
import { ScrollView } from 'react-native';
import { AuthorProfileWidget } from '@/cms/renderer/author-profile-widget';
import { ThemedText } from '@/components/themed-text';
export default function MemberProfileRoute() {
 const params=useLocalSearchParams<{siteSlug?:string|string[];handle?:string|string[]}>(),siteSlug=String(params.siteSlug??''),handle=String(params.handle??'');
 return <ScrollView contentContainerStyle={{gap:12,padding:16}}><Link href={`/s/${siteSlug}` as never}><ThemedText>← Retour au site</ThemedText></Link><AuthorProfileWidget siteSlug={siteSlug} handle={handle}/></ScrollView>;
}
