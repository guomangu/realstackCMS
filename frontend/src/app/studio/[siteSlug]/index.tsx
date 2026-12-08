import { Redirect, useLocalSearchParams } from 'expo-router';
export default function StudioIndex() { const { siteSlug } = useLocalSearchParams<{ siteSlug: string }>(); return <Redirect href={`/studio/${siteSlug}/dashboard` as never} />; }
