import { Redirect, useLocalSearchParams } from 'expo-router'
import { ScrollView } from 'react-native'
import { AuthorProfileWidget } from '@/cms/renderer/author-profile-widget'
import { SiteLink } from '@/components/site-link'
import { ThemedText } from '@/components/themed-text'
import { siteBuild } from '@/lib/site-build'

export default function PublicMember() {
  const { handle } = useLocalSearchParams<{ handle?: string }>()
  if (!siteBuild) return <Redirect href="/" />
  return <ScrollView contentContainerStyle={{ gap: 12, padding: 16 }}>
    <SiteLink href="/"><ThemedText>← Retour au site</ThemedText></SiteLink>
    <AuthorProfileWidget siteSlug={siteBuild.siteSlug} handle={handle ?? ''} />
  </ScrollView>
}
