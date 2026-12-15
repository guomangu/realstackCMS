import { Redirect, useLocalSearchParams } from 'expo-router'
import { SitePageScreen } from '@/cms/site-page-screen'
import { siteBuild } from '@/lib/site-build'
import { isSiteBuildPrivatePath } from '@/lib/site-build-paths'

export default function PublicSitePath() {
  const { path } = useLocalSearchParams<{ path?: string | string[] }>()
  const pathname = '/' + (Array.isArray(path) ? path.join('/') : path ?? '')
  if (!siteBuild || isSiteBuildPrivatePath(pathname)) return <Redirect href="/" />
  return <SitePageScreen siteSlugOverride={siteBuild.siteSlug} pathOverride={pathname} />
}
