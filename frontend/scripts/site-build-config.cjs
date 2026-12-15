const fs = require('node:fs')

const keys = new Set(['siteSlug', 'name', 'apiOrigin', 'iosBundleIdentifier', 'androidPackage', 'easProjectId'])
const slug = /^[a-z][a-z0-9-]{0,62}$/
const iosId = /^[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/
const androidId = /^[A-Za-z][A-Za-z0-9_]*(?:\.[A-Za-z][A-Za-z0-9_]*)+$/
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function validateSiteBuild(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).some(k => !keys.has(k))) {
    throw new Error('Configuration site invalide ou champs inconnus.')
  }
  const { siteSlug, name, apiOrigin, iosBundleIdentifier, androidPackage, easProjectId } = input
  if (typeof siteSlug !== 'string' || !slug.test(siteSlug)) throw new Error('Slug de site invalide.')
  if (typeof name !== 'string' || !name.trim() || name.length > 120 || /[\x00-\x1f]/.test(name)) throw new Error('Nom de site invalide.')
  if (typeof iosBundleIdentifier !== 'string' || !iosId.test(iosBundleIdentifier)) throw new Error('Identifiant iOS invalide.')
  if (typeof androidPackage !== 'string' || !androidId.test(androidPackage)) throw new Error('Identifiant Android invalide.')
  if (easProjectId !== undefined && (typeof easProjectId !== 'string' || !uuid.test(easProjectId))) throw new Error('Identifiant EAS invalide.')
  let url
  try { url = new URL(apiOrigin) } catch { throw new Error('Origine API HTTPS invalide.') }
  if (typeof apiOrigin !== 'string' || !/^https:\/\/[^/?#\\\s]+\/?$/i.test(apiOrigin) ||
      url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error('Origine API HTTPS invalide.')
  }
  return { siteSlug, name: name.trim(), apiOrigin: url.origin, iosBundleIdentifier, androidPackage,
    ...(easProjectId === undefined ? {} : { easProjectId }) }
}

function loadSiteBuild(file) {
  let raw
  try { raw = fs.readFileSync(file, 'utf8') } catch (error) {
    if (error.code === 'ENOENT') return null
    throw error
  }
  return validateSiteBuild(JSON.parse(raw))
}

function configureExpo(config, siteBuild) {
  if (!siteBuild) return config
  const site = validateSiteBuild(siteBuild)
  return {
    ...config, name: site.name, slug: site.siteSlug, scheme: site.siteSlug,
    ios: { ...config.ios, bundleIdentifier: site.iosBundleIdentifier },
    android: { ...config.android, package: site.androidPackage },
    extra: { ...config.extra, siteBuild: site,
      ...(site.easProjectId ? { eas: { ...config.extra?.eas, projectId: site.easProjectId } } : {}) },
  }
}

module.exports = { validateSiteBuild, loadSiteBuild, configureExpo }
