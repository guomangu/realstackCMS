const list = (value) => Array.isArray(value) ? value : []

export function normalizePublicManifest(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null
  const source = payload.manifest && typeof payload.manifest === 'object' && !Array.isArray(payload.manifest) ? payload.manifest : payload
  const site = source.site && typeof source.site === 'object' && !Array.isArray(source.site) ? source.site : {}
  const theme = source.theme && typeof source.theme === 'object' && !Array.isArray(source.theme) ? source.theme : {}
  return {
    site: { ...site },
    theme: { ...theme },
    navigation: list(source.navigation).filter((item) => item && typeof item === 'object' && !Array.isArray(item)),
    pages: list(source.pages).filter((item) => item && typeof item === 'object' && !Array.isArray(item)),
    entities: list(source.entities).filter((item) => item && typeof item === 'object' && !Array.isArray(item)),
  }
}
