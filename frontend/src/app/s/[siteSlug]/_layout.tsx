import { Redirect, Slot, useLocalSearchParams } from 'expo-router'
import { siteBuild } from '@/lib/site-build'

export default function PublicSiteLayout() {
  const { siteSlug } = useLocalSearchParams<{ siteSlug?: string }>()
  if (siteBuild && siteSlug !== siteBuild.siteSlug) return <Redirect href="/" />
  return <Slot />
}
