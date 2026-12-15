import { Link } from 'expo-router'
import type { ComponentProps } from 'react'
import { siteBuild } from '@/lib/site-build'
import { siteBuildLinkHref } from '@/lib/site-build-paths'

export function SiteLink({ href, ...props }: ComponentProps<typeof Link>) {
  const target = typeof href === 'string' ? siteBuildLinkHref(href, siteBuild?.siteSlug) : href
  return <Link {...props} href={target as never} />
}
