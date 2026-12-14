import type { Context } from 'hono'
import { z } from 'zod'
import type { EndUserStore, EndUser } from '../cms/auth/end-user-store.js'
import { verifyEndUserJwt } from '../cms/auth/end-user-jwt.js'
import type { Authorizer } from '../cms/auth/authorizer.js'
import type { SiteStore } from '../cms/admin/site-store.js'
import type { SocialInteractionStore } from '../cms/social-interactions/social-interaction-store.js'
import type { createDocumentService } from '../cms/documents/document-service.js'
import type { SchemaRegistry } from '../cms/registry/schema-registry.js'
import type { MediaStore } from '../cms/media/media-repo.js'
import type { StoryPhotoUploadService } from '../cms/media/story-photo-upload.js'
import type { StoryViewStore } from '../cms/social-interactions/story-view-store.js'
import type { StorageDriver } from '../cms/media/storage-driver.js'
import { slugifyHandle } from '../cms/documents/public-doc-summary.js'
import { ApiError } from '../lib/errors.js'

export const CommentBody = z.object({ body: z.string().trim().min(1).max(2000) }).strict()
export const ModerationStatus = z.enum(['pending', 'approved', 'rejected'])
export const AdminCommentPatch = z.object({ status: z.enum(['approved', 'rejected']) }).strict()
const publicHandle = z.string().trim().min(2).max(40).regex(/^[a-zA-Z0-9_.-]+$/)
const postIdParam = z.string().trim().min(1).max(128)

export interface PublicSocialInteractionDeps {
  sites: SiteStore; users: EndUserStore; store: SocialInteractionStore; secret: string
  documents: ReturnType<typeof createDocumentService>; registry: SchemaRegistry
  media?: Pick<MediaStore, 'findById'>; storage?: StorageDriver; storyPhotoUpload?: StoryPhotoUploadService
  storyViews?: StoryViewStore; authorizer?: Authorizer
}

export function createSocialInteractionContext(deps: PublicSocialInteractionDeps) {
  return {
    site: async (slug: string) => {
      const site = await deps.sites.findBySlug(slug)
      if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
      return site
    },
    viewer: async (c: Context, siteId: string, required: boolean): Promise<EndUser | null> => {
      const header = c.req.header('authorization')
      if (!header) { if (required) throw new ApiError(401, 'AUTH_REQUIRED', 'Connectez-vous pour participer.'); return null }
      const claims = verifyEndUserJwt(header.replace(/^Bearer\s+/i, ''), deps.secret, siteId)
      if (!claims) throw new ApiError(401, 'AUTH_REQUIRED', 'Session visiteur invalide ou expirée.')
      const user = await deps.users.findById(siteId, claims.sub)
      if (!user || user.blocked || !user.confirmed) throw new ApiError(401, 'AUTH_REQUIRED', 'Compte visiteur indisponible.')
      return user
    },
    document: async (siteId: string, entityUid: string, documentId: string) => {
      if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,99}$/.test(entityUid)) throw new ApiError(400, 'INVALID_ENTITY_UID', 'Type de contenu invalide.')
      const id = postIdParam.parse(documentId), doc = await deps.documents.documents(siteId, entityUid).findOne(id, { status: 'published' })
      if (!doc) throw new ApiError(404, 'DOCUMENT_NOT_FOUND', 'Publication introuvable.')
      return doc
    },
    profile: async (siteId: string, input: string) => {
      const handle = publicHandle.parse(input).toLowerCase()
      const matches = (await deps.users.listUsers(siteId)).filter((user) => user.confirmed && !user.blocked && Boolean(user.username) && slugifyHandle(user.username!) === handle)
      if (matches.length > 1) throw new ApiError(409, 'PROFILE_HANDLE_AMBIGUOUS', 'Ce pseudo public est ambigu.')
      if (!matches[0]) throw new ApiError(404, 'PROFILE_NOT_FOUND', 'Profil introuvable.')
      return { user: matches[0], handle }
    },
    baseLikes: (value: unknown) => { const number = Number(value ?? 0); return Number.isFinite(number) ? Math.max(0, Math.floor(number)) : 0 },
  }
}
