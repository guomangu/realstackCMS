import { useLocalSearchParams } from 'expo-router';
import { EndUserPortalScreen } from '@/cms/enduser-portal-screen';
export default function VisitorAccountRoute() {
 const {siteSlug}=useLocalSearchParams<{siteSlug:string}>();
 return <EndUserPortalScreen siteSlug={String(siteSlug??'')}/>;
}
