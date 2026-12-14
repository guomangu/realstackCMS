import assert from 'node:assert/strict'
import { test } from 'node:test'
import { closeDb, getSql } from '../src/db/client.js'
import { runMigrations } from '../src/db/migrate.js'
import { createDrizzleStoryMediaRetentionStore } from '../src/cms/media/story-media-retention-store.drizzle.js'

const hasDb = Boolean(process.env.DATABASE_URL)
test('0091 enqueues only safe story media, claims once, leases retries, and finalizes snapshots', { skip: !hasDb && 'DATABASE_URL requis (PostgreSQL de test isolé)' }, async () => {
  await runMigrations(); await runMigrations()
  const sql = getSql(), now = new Date(), slug = `p58-retention-${Date.now().toString(36)}`, sites: string[] = [], types: string[] = []
  const store = createDrizzleStoryMediaRetentionStore()
  try {
    for (const suffix of ['a', 'b']) {
      const [site] = await sql`INSERT INTO cms_sites (slug,name,status) VALUES (${`${slug}-${suffix}`},${slug},'published') RETURNING id`
      sites.push(String(site.id))
      for (const uid of ['story', 'post']) {
        const [type] = await sql`INSERT INTO cms_entity_types (site_id,uid,display_name,singular_name,plural_name) VALUES (${site.id},${uid},${uid},${uid},${`${uid}s`}) RETURNING id`
        types.push(String(type.id))
      }
    }
    const media = async (site: string, name: string, variants = {}, createdAt?: Date) => {
      const url = `/api/v1/media/${name}`
      const [row] = await sql`INSERT INTO cms_media (site_id,filename,mime_type,size_bytes,storage_key,url,variants,created_at) VALUES (${site},${name},'image/png',12,${name},${url},${sql.json(variants as never)}::jsonb,coalesce(${createdAt?.toISOString() ?? null}::timestamptz,now())) RETURNING id`
      return { id: String(row.id), url, storageKey: name }
    }
    const doc = (site: string, type: string, uid: string, data: unknown, status = 'published', deletedAt: string | null = null) =>
      sql`INSERT INTO cms_documents (site_id,entity_type_id,entity_uid,status,data,deleted_at) VALUES (${site},${type},${uid},${status},${sql.json(data as never)}::jsonb,${deletedAt})`
    const expiredAt = new Date(now.getTime() - 60_000).toISOString(), activeAt = new Date(now.getTime() + 3_600_000).toISOString()
    const old = await media(sites[0]!, 'legacy-old.png'), deleted = await media(sites[0]!, 'deleted-story.png')
    const orphanCreated = new Date(now.getTime() - 25 * 60 * 60_000)
    const active = await media(sites[0]!, 'active.png'), orphan = await media(sites[0]!, 'orphan.png', { storyScoped: true }, orphanCreated)
    const orphanShared = await media(sites[0]!, 'orphan-shared.png', { storyScoped: true }, orphanCreated)
    const orphanDeleted = await media(sites[0]!, 'orphan-deleted.png', { storyScoped: true })
    await sql`UPDATE cms_media SET deleted_at=${now.toISOString()} WHERE id=${orphanDeleted.id}`
    const orphanRecent = await media(sites[0]!, 'orphan-recent.png', { storyScoped: true })
    await doc(sites[0]!, types[0]!, 'story', { media: old.id, 'expires-at': expiredAt })
    await doc(sites[0]!, types[0]!, 'story', { media: deleted.id, 'expires-at': activeAt }, 'published', now.toISOString())
    await doc(sites[0]!, types[0]!, 'story', { media: active.id, 'expires-at': activeAt })
    await doc(sites[0]!, types[1]!, 'post', { media: orphanShared.id }, 'draft')
    const shared = [
      { media: (await media(sites[0]!, 'shared-id.png')).id, ref: (id: string, _url?: string) => ({ media: id }) },
      { media: (await media(sites[0]!, 'shared-object.png')).id, ref: (id: string, _url?: string) => ({ media: { id } }) },
      { media: (await media(sites[0]!, 'shared-array.png')).id, ref: (id: string, _url?: string) => ({ media: [{ id: 'other' }, { id }] }) },
      { media: (await media(sites[0]!, 'shared-array-string.png')).id, ref: (id: string, _url?: string) => ({ media: ['other', id] }) },
      { media: (await media(sites[0]!, 'shared-object-url.png')), ref: (_id: string, url?: string) => ({ media: { url } }) },
      { media: (await media(sites[0]!, 'shared-array-url.png')), ref: (_id: string, url?: string) => ({ media: [{ url }] }) },
    ]
    for (const item of shared) {
      const id = typeof item.media === 'string' ? item.media : item.media.id
      const url = typeof item.media === 'string' ? `/api/v1/media/${id}` : item.media.url
      await doc(sites[0]!, types[0]!, 'story', { media: id, 'expires-at': expiredAt })
      await doc(sites[0]!, types[1]!, 'post', item.ref(id, url), 'draft')
    }
    const crossSite = await media(sites[0]!, 'cross-site-shared.png'), siteB = await media(sites[1]!, 'site-b-expired.png')
    await doc(sites[0]!, types[0]!, 'story', { media: crossSite.id, 'expires-at': expiredAt })
    await doc(sites[1]!, types[3]!, 'post', { media: crossSite.id })
    await doc(sites[1]!, types[2]!, 'story', { media: siteB.id, 'expires-at': expiredAt })
    const raced = await media(sites[0]!, 'claim-race.png')
    await doc(sites[0]!, types[0]!, 'story', { media: raced.id, 'expires-at': expiredAt })
    const [probe] = await sql`SELECT count(*) FILTER (WHERE entity_uid='story') AS stories,
      count(*) FILTER (WHERE entity_uid='story' AND status='published' AND deleted_at IS NULL AND (data->>'expires-at')::timestamptz <= ${now.toISOString()}::timestamptz) AS expired
      FROM cms_documents WHERE site_id IN (${sites[0]},${sites[1]})`
    const storyRows = await sql`SELECT count(*) FILTER (WHERE jsonb_typeof(data)='object') AS objects,
      count(*) FILTER (WHERE entity_uid='story' AND status='published' AND deleted_at IS NULL AND (data->>'expires-at')::timestamptz <= ${now.toISOString()}::timestamptz) AS expired
      FROM cms_documents WHERE site_id IN (${sites[0]},${sites[1]})`
    const enqueued = await store.enqueueDueStoryMedia(now, 100); await store.enqueueDueStoryMedia(now, 100)
    await doc(sites[0]!, types[1]!, 'post', { media: raced.id })
    const queuedRows = await sql`SELECT media_id,run_after,lease_until,last_error_code FROM cms_story_media_retention WHERE site_id IN (${sites[0]},${sites[1]})`
    const [claimedA, claimedB] = await Promise.all([
      store.claimExpiredStoryMedia(now, 100, 3600), createDrizzleStoryMediaRetentionStore().claimExpiredStoryMedia(now, 100, 3600),
    ])
    const mine = [...claimedA, ...claimedB].filter((item) => sites.includes(item.siteId))
    const expected = new Set([old.id, deleted.id, orphan.id, orphanDeleted.id, siteB.id])
    assert.deepEqual(new Set(mine.map((item) => item.mediaId)), expected, `now=${now.toISOString()}, expired=${expiredAt}, probe=${JSON.stringify(probe)}, storyRows=${JSON.stringify(storyRows)}, enqueue=${enqueued}, queued=${JSON.stringify(queuedRows)}`)
    assert.equal(new Set(mine.map((item) => `${item.siteId}:${item.mediaId}`)).size, mine.length)
    assert.ok(!mine.some((item) => [active.id, orphanShared.id, orphanRecent.id, crossSite.id, raced.id, ...shared.map((ref) => typeof ref.media === 'string' ? ref.media : ref.media.id)].includes(item.mediaId)))
    assert.ok(!(await store.claimExpiredStoryMedia(now, 100, 3600)).some((item) => expected.has(item.mediaId)))
    const [marked] = await sql`SELECT variants,deleted_at FROM cms_media WHERE id=${old.id}`
    assert.equal((marked.variants as Record<string, unknown>).storyScoped, true); assert.ok(marked.deleted_at)
    const retry = mine.find((item) => item.mediaId === old.id)!, retryAt = new Date(now.getTime() + 30_000)
    await store.retryStoryMediaPurge(retry.siteId, retry.mediaId, retryAt, 'STORAGE_DELETE_FAILED')
    assert.ok(!(await store.claimExpiredStoryMedia(now, 100, 3600)).some((item) => item.mediaId === old.id))
    const resumed = await store.claimExpiredStoryMedia(retryAt, 100, 3600)
    assert.equal(resumed.find((item) => item.mediaId === old.id)?.storageKey, old.storageKey)
    await store.markStoryMediaPurged(retry.siteId, retry.mediaId)
    const [row] = await sql`SELECT purged_at,last_error_code FROM cms_story_media_retention WHERE site_id=${retry.siteId} AND media_id=${retry.mediaId}`
    assert.ok(row.purged_at); assert.equal(row.last_error_code, null)
    await store.enqueueDueStoryMedia(retryAt, 100)
    assert.ok(!(await store.claimExpiredStoryMedia(retryAt, 100, 3600)).some((item) => item.mediaId === old.id))
  } finally {
    for (const site of sites) {
      await sql`DELETE FROM cms_story_media_retention WHERE site_id=${site}`
      await sql`DELETE FROM cms_documents WHERE site_id=${site}`; await sql`DELETE FROM cms_media WHERE site_id=${site}`
      await sql`DELETE FROM cms_entity_types WHERE site_id=${site}`; await sql`DELETE FROM cms_sites WHERE id=${site}`
    }
    await closeDb()
  }
})
