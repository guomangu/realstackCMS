import Constants from 'expo-constants'

export interface SiteBuild {
  siteSlug: string
  name: string
  apiOrigin: string
  iosBundleIdentifier?: string
  androidPackage?: string
  easProjectId?: string
}

const value: unknown = Constants.expoConfig?.extra?.siteBuild
const candidate = value as Partial<SiteBuild> | null | undefined
export const siteBuild: SiteBuild | null = candidate
  && typeof candidate.siteSlug === 'string' && /^[a-z][a-z0-9-]{0,62}$/.test(candidate.siteSlug)
  && typeof candidate.name === 'string' && typeof candidate.apiOrigin === 'string'
  ? candidate as SiteBuild : null
