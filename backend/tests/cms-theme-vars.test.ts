import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { buildSiteThemeCss, interpolateSiteVars, normalizeSiteTheme, renderSiteBackdrop } from '../src/cms/pages/site-theme.js'
import { renderPageHtml } from '../src/cms/pages/ssr-html.js'
import { BlueprintSchema } from '../src/cms/ai/blueprint.schema.js'
test('theme modes, overrides, and recursive interpolation', () => {
  for (const mode of ['dark', 'dim', 'light'] as const) assert.equal(normalizeSiteTheme({ mode }).mode, mode)
  const theme = normalizeSiteTheme({ mode: 'dim', colors: { accent: '#aabbcc' } }, { customVars: { title: 'Welcome' }, backgroundVideoUrl: '/api/v1/media/bg.mp4' })
  assert.equal(theme.colors.accent, '#aabbcc')
  assert.match(buildSiteThemeCss(theme), /--rs-accent:#aabbcc/)
  assert.match(renderSiteBackdrop(theme), /autoplay muted loop playsinline/)
  assert.deepEqual(interpolateSiteVars({ title: '{{var.title}}' }, { title: 'Welcome' }), { title: 'Welcome' })
})
test('SSR emits theme metadata and safe image backdrop; blueprint retains variables', () => {
  const rendered = { site: { slug: 'site', name: 'Site', domain: null, defaultLocale: 'fr', locales: ['fr'], localeFallback: {}, themeTokens: { mode: 'light' }, siteVariables: { backgroundImageUrl: 'https://cdn.test/a.png', customVars: { hero: 'Bonjour' } }, navigation: [], seoDefaults: {}, status: 'published' }, path: '/', page: null, entity: null, routeParams: {}, views: [], viewsData: {}, cardTemplates: [], seo: {}, etag: 'x' } as never
  const html = renderPageHtml({ rendered, locale: 'fr', payload: { title: '{{var.hero}}' } })
  assert.match(html, /data-theme-mode="light"/)
  assert.match(html, /--rs-bg:#f8fafc/)
  assert.match(html, /<img class="rs-site-backdrop"/)
  const bp = BlueprintSchema.parse({ site: { slug: 'site', name: 'Site', locales: ['fr'], siteVariables: { customVars: { hero: 'Bonjour' } } } })
  assert.equal((bp.site.siteVariables as Record<string, unknown>).customVars !== undefined, true)
})
