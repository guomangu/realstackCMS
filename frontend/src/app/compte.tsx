import { Redirect } from 'expo-router'
import { EndUserPortalScreen } from '@/cms/enduser-portal-screen'
import { siteBuild } from '@/lib/site-build'

export default function PublicAccount() {
  return siteBuild ? <EndUserPortalScreen siteSlug={siteBuild.siteSlug} /> : <Redirect href="/" />
}
