import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createApp } from '../src/app.js'
import { createMemoryCanvasStore } from '../src/cms/canvas/canvas-store.memory.js'
import { createMemoryDomainStore } from './helpers/memory-domain-store.js'
import { setup } from './cms-ssr.support.js'

async function rootSetup() {
  const fixture = await setup()
  const { stores, pres, site, renderBase, tagCache } = fixture
  const domains = createMemoryDomainStore()
  const domain = await domains.create(site.id, {
    hostname: 'demo.example.com', role: 'primary', verificationToken: 'test',
  })
  await domains.setDnsStatus(domain.id, 'verified', new Date())
  await stores.sites.update(site.id, { navigation: [{ label: 'Bonjour', path: '/hello' }] })
  await pres.pages.upsert(site.id, 'home', { slug: 'home', path: '/', title: 'Accueil démo', status: 'published', locale: 'fr' })
  const canvas = createMemoryCanvasStore()
  await canvas.saveRegion(site.id, null, {
    slug: 'header', name: 'Header', region: 'header', enabled: true,
    tree: [{ type: 'ui.site_nav', props: { title: 'Accueil' } }],
  })
  await pres.pages.upsert(site.id, 'p1', {
    slug: 'hello', path: '/hello', title: 'Bonjour', status: 'published', locale: 'fr',
    tree: [{ type: 'ui.content_card', props: { title: 'Carte', href: '/hello' } }],
  })
  const app = createApp({ domainResolver: { domains }, ssr: { ...renderBase, canvas, tagCache, domains, adminHost: 'admin.example.com' } })
  return { ...fixture, app, domains, domain }
}

const request = (app: ReturnType<typeof createApp>, path: string, host = 'demo.example.com', extra: Record<string, string> = {}) =>
  app.request(path, { headers: { host, ...extra } })

describe('Site public à la racine du domaine', () => {
  it('sert l’accueil et les pages profondes avec liens et métadonnées du domaine', async () => {
    const { app } = await rootSetup()
    const home = await request(app, '/')
    assert.equal(home.status, 200)
    const html = await home.text()
    assert.match(html, /<h1>Accueil démo<\/h1>/)
    assert.match(html, /href="\/hello"/)
    assert.doesNotMatch(html, /href="\/s\/demo\/hello"/)
    const deep = await request(app, '/hello')
    assert.equal(deep.status, 200)
    const deepHtml = await deep.text()
    assert.match(deepHtml, /rel="canonical" href="https:\/\/demo\.example\.com\/hello"/)
    assert.match(deepHtml, /href="\/hello"/)
    assert.match(deepHtml, /href="\/"/)
    assert.doesNotMatch(deepHtml, /href="\/s\/demo(?:\/hello)?"/)
    assert.equal((await request(app, '/absent')).status, 404)
  })

  it('isole le cache des deux espaces URL et conserve les redirections', async () => {
    const { app, site, redirects } = await rootSetup()
    const legacy = await (await request(app, '/s/demo/hello')).text()
    const root = await (await request(app, '/hello')).text()
    assert.match(legacy, /href="\/s\/demo\/hello"/)
    assert.match(root, /href="\/hello"/)
    assert.doesNotMatch(root, /href="\/s\/demo\/hello"/)
    await redirects.create(site.id, { sourcePath: '/old', targetPath: '/hello', statusCode: 301 })
    const redirect = await request(app, '/old')
    assert.equal(redirect.status, 301)
    assert.equal(redirect.headers.get('location'), '/hello')
    const old = await request(app, '/s/demo/old')
    assert.equal(old.headers.get('location'), '/s/demo/hello')
  })

  it('refuse les domaines non vérifiés, sites brouillons et en-têtes transférés forgés', async () => {
    const { app, domains, domain, stores, site } = await rootSetup()
    await domains.setDnsStatus(domain.id, 'pending', null)
    assert.doesNotMatch(await (await request(app, '/hello')).text(), /<h1>Bonjour<\/h1>/)
    await domains.setDnsStatus(domain.id, 'verified', new Date())
    await stores.sites.update(site.id, { status: 'draft' })
    assert.doesNotMatch(await (await request(app, '/hello')).text(), /<h1>Bonjour<\/h1>/)
    await stores.sites.update(site.id, { status: 'published' })
    for (const role of ['api', 'preview'] as const) {
      const row = await domains.create(site.id, { hostname: role + '.example.com', role, verificationToken: 'test' })
      await domains.setDnsStatus(row.id, 'verified', new Date())
      assert.doesNotMatch(await (await request(app, '/hello', row.hostname)).text(), /<h1>Bonjour<\/h1>/)
    }
    const forged = await request(app, '/hello', 'unknown.example.com', { 'x-forwarded-host': 'demo.example.com' })
    assert.doesNotMatch(await forged.text(), /<h1>Bonjour<\/h1>/)
  })

  it('sert l’hôte d’administration mappé et laisse libres les chemins réservés', async () => {
    const { app, domains, site } = await rootSetup()
    const admin = await domains.create(site.id, { hostname: 'admin.example.com', role: 'alias', verificationToken: 'test' })
    const unmapped = await request(app, '/', admin.hostname)
    assert.doesNotMatch(await unmapped.text(), /<h1>Accueil démo<\/h1>/)
    await domains.setDnsStatus(admin.id, 'verified', new Date())
    const mapped = await request(app, '/', admin.hostname)
    assert.equal(mapped.status, 200)
    assert.match(await mapped.text(), /<h1>Accueil démo<\/h1>/)
    const alias = await domains.create(site.id, { hostname: 'alias.example.com', role: 'alias', redirectToPrimary: true, verificationToken: 'test' })
    await domains.setDnsStatus(alias.id, 'verified', new Date())
    const redirect = await request(app, '/hello?x=1', alias.hostname)
    assert.equal(redirect.status, 301)
    assert.equal(redirect.headers.get('location'), 'https://demo.example.com/hello?x=1')
    for (const path of ['/', '/studio', '/studio/demo', '/login', '/accept-invitation', '/reset-password', '/api/unknown', '/_expo/unknown.js', '/assets/unknown.png']) {
      const result = await request(app, path, 'demo.example.com')
      assert.doesNotMatch(await result.text(), /<h1>Accueil démo<\/h1>|<h1>Bonjour<\/h1>/, path)
    }
  })
})
