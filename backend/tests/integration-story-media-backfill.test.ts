import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { closeDb, getSql } from '../src/db/client.js'
import { runMigrations } from '../src/db/migrate.js'
import { createDrizzleMediaStore } from '../src/cms/media/media-repo.js'
import { createDrizzleMediaDamStore } from '../src/cms/media/media-dam-store.drizzle.js'

const hasDb = Boolean(process.env.DATABASE_URL)
test('0090 backfills exclusive published story media by string or object ID, idempotently', { skip: !hasDb && 'DATABASE_URL requis (base PostgreSQL de test isolée)' }, async () => {
  await runMigrations()
  const sql = getSql(), slug = `p57-backfill-${Date.now().toString(36)}`, migration = await readFile(new URL('../src/db/migrations/0090_story_scoped_media_backfill.sql', import.meta.url), 'utf8')
  let siteId = '', storyTypeId = '', postTypeId = ''
  try {
    const [site] = await sql`INSERT INTO cms_sites (slug,name,status) VALUES (${slug},${slug},'published') RETURNING id`
    siteId = String(site.id)
    const [storyType] = await sql`INSERT INTO cms_entity_types (site_id,uid,display_name,singular_name,plural_name) VALUES (${siteId},'story','Story','Story','Stories') RETURNING id`
    const [postType] = await sql`INSERT INTO cms_entity_types (site_id,uid,display_name,singular_name,plural_name) VALUES (${siteId},'post','Post','Post','Posts') RETURNING id`
    storyTypeId = String(storyType.id); postTypeId = String(postType.id)
    const media = async (name: string) => {
      const [row] = await sql`INSERT INTO cms_media (site_id,filename,mime_type,size_bytes,storage_key,url,variants) VALUES (${siteId},${name},'image/png',12,${name},${`/api/v1/media/${name}`},'{}'::jsonb) RETURNING id`
      return String(row.id)
    }
    const story = (typeId: string, data: unknown, deleted = false, status = 'published') => sql`INSERT INTO cms_documents (site_id,entity_type_id,entity_uid,status,data,deleted_at) VALUES (${siteId},${typeId},${typeId === storyTypeId ? 'story' : 'post'},${status},${JSON.stringify(data)}::jsonb,${deleted ? new Date().toISOString() : null})`
    const stringId = await media('string.png'), objectId = await media('object.png'), sharedId = await media('shared.png'), draftId = await media('draft.png'), deletedId = await media('deleted.png')
    const stickyId = await media('sticky.png'), store = createDrizzleMediaStore()
    await store.markStoryScoped(stickyId)
    await store.updateProcessed(stickyId, { width: 20, height: 30, variants: { thumbnail: 'thumb.webp' } })
    const processed = await store.findById(stickyId)
    assert.equal(processed?.variants.storyScoped, true); assert.equal(processed?.variants.thumbnail, 'thumb.webp')
    const patched = await createDrizzleMediaDamStore().patch(siteId, stickyId, { altText: 'Edited', variants: { storyScoped: false, editor: { rotateDeg: 90 } } })
    assert.equal(patched?.variants.storyScoped, true); assert.deepEqual(patched?.variants.editor, { rotateDeg: 90 }); assert.equal(patched?.altText, 'Edited')
    await story(storyTypeId, { media: stringId }); await story(storyTypeId, { media: { id: objectId } })
    await story(storyTypeId, { media: sharedId }); await story(postTypeId, { media: sharedId })
    await story(storyTypeId, { media: draftId }, false, 'draft'); await story(storyTypeId, { media: deletedId }, true)
    await sql.unsafe(migration)
    const readFlags = async () => new Map((await sql`SELECT id,variants FROM cms_media WHERE site_id=${siteId}`).map((row) => [String(row.id), row.variants as Record<string, unknown>]))
    let flags = await readFlags()
    assert.equal(flags.get(stringId)?.storyScoped, true); assert.equal(flags.get(objectId)?.storyScoped, true)
    assert.equal(flags.get(sharedId)?.storyScoped, undefined); assert.equal(flags.get(draftId)?.storyScoped, undefined); assert.equal(flags.get(deletedId)?.storyScoped, undefined)
    const first = [...flags.entries()]
    await sql.unsafe(migration); flags = await readFlags()
    assert.deepEqual([...flags.entries()], first)
  } finally {
    if (siteId) { await sql`DELETE FROM cms_documents WHERE site_id=${siteId}`; await sql`DELETE FROM cms_media WHERE site_id=${siteId}` }
    if (storyTypeId || postTypeId) await sql`DELETE FROM cms_entity_types WHERE site_id=${siteId}`
    if (siteId) await sql`DELETE FROM cms_sites WHERE id=${siteId}`
    await closeDb()
  }
})
