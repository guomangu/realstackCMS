import { Hono } from 'hono'
import { z } from 'zod'
import { createHash } from 'node:crypto'
import { ApiError } from '../lib/errors.js'
import { allowAllAuthorizer, type Authorizer } from '../cms/auth/authorizer.js'
import type { SiteStore } from '../cms/admin/site-store.js'
import type { MediaStore } from '../cms/media/media-repo.js'
import type { StorageDriver } from '../cms/media/storage-driver.js'
import { deleteMediaVariants, hashParams, readVariant, variantPathFor, writeVariant } from '../cms/media/variant-cache.js'
import { resolveTransform, transformBuffer, type TransformParams } from '../cms/media/media-transformer.js'
import type { Sharp } from 'sharp'

const FocalSchema = z.object({
  focalX: z.number().min(0).max(1),
  focalY: z.number().min(0).max(1),
})

const EXT_BY_FORMAT = { webp: '.webp', avif: '.avif', jpeg: '.jpg', png: '.png' } as const
const REVALIDATABLE = 'public, max-age=0, must-revalidate'

function variantEtag(bytes: Buffer): string {
  return `"${createHash('sha256').update(bytes).digest('hex')}"`
}

function matchesIfNoneMatch(header: string | undefined, etag: string): boolean {
  return (header ?? '').split(',').some((value) => {
    const candidate = value.trim()
    return candidate === '*' || candidate.replace(/^W\//, '') === etag
  })
}

export interface MediaTransformDeps {
  sites: SiteStore
  media: MediaStore
  storage: StorageDriver
  sharpImpl?: (buf: Buffer) => Sharp
  authorizer?: Authorizer
}

/** Transformations d'images à la volée (presets + cache de variantes) et point focal. */
export function createMediaTransformRouter(deps: MediaTransformDeps): Hono {
  const router = new Hono()
  const auth = deps.authorizer ?? allowAllAuthorizer
  const mediaForSite = async (siteSlug: string, mediaId: string) => {
    const site = await deps.sites.findBySlug(siteSlug)
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const media = await deps.media.findById(mediaId)
    if (!media || media.siteId !== site.id) throw new ApiError(404, 'MEDIA_NOT_FOUND', 'Média introuvable.')
    return media
  }

  router.get('/api/v1/cms/:siteSlug/media/:mediaId/transform', async (c) => {
    const found = await mediaForSite(c.req.param('siteSlug'), c.req.param('mediaId'))
    if (found.variants.storyScoped === true) throw new ApiError(404, 'MEDIA_NOT_FOUND', 'Média introuvable.')
    if (!found.mimeType.startsWith('image/') || found.mimeType === 'image/svg+xml') {
      throw new ApiError(400, 'NOT_AN_IMAGE', 'Transformation réservée aux images raster.')
    }
    let params: TransformParams
    try {
      params = resolveTransform(c.req.query())
    } catch (error) {
      if (error instanceof ApiError) throw error
      throw new ApiError(400, 'TRANSFORM_INVALID', 'Paramètres de transformation invalides.')
    }
    const hash = hashParams(params)
    const variantPath = variantPathFor(found.storageKey, hash, EXT_BY_FORMAT[params.format])
    const cached = await readVariant(variantPath)
    if (cached) {
      const etag = variantEtag(cached), headers = { etag, 'cache-control': REVALIDATABLE, 'x-cache': 'hit' }
      if (matchesIfNoneMatch(c.req.header('if-none-match'), etag)) return c.body(null, 304, headers)
      return c.body(cached as never, 200, { ...headers, 'content-type': `image/${params.format}` })
    }
    const original = await deps.storage.get(found.storageKey)
    const out = await transformBuffer(original, params, { x: found.focalX, y: found.focalY }, deps.sharpImpl)
    await writeVariant(variantPath, out.buffer)
    const etag = variantEtag(out.buffer), headers = { etag, 'cache-control': REVALIDATABLE, 'x-cache': 'miss' }
    if (matchesIfNoneMatch(c.req.header('if-none-match'), etag)) return c.body(null, 304, headers)
    return c.body(out.buffer as never, 200, {
      'content-type': out.mimeType,
      ...headers,
      'x-variant': `${out.width}x${out.height}`,
    })
  })

  router.patch('/api/v1/cms/:siteSlug/media/:mediaId/focal', async (c) => {
    await auth.authorize(c, 'media:write')
    const found = await mediaForSite(c.req.param('siteSlug'), c.req.param('mediaId'))
    const input = FocalSchema.parse(await c.req.json().catch(() => ({})))
    const updated = await deps.media.updateFocal(found.id, input.focalX, input.focalY)
    await deleteMediaVariants(updated.storageKey)
    return c.json(updated)
  })

  return router
}
