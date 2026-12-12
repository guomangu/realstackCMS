import { and, desc, eq, isNull, or } from 'drizzle-orm'
import { cmsSocialChannels, cmsSocialPosts } from '../../db/schema-social.js'
import { cmsDocuments } from '../../db/schema/documents.js'
import { cmsMedia } from '../../db/schema/revisions-media.js'
import { mediaReferenceId } from '../documents/public-media-hydration.js'
import { instagramPostFromDocument } from './instagram-post.js'
import type { SocialChannel, SocialPost, SocialStore } from './social-store.js'

export class PgSocialStore implements SocialStore {
  constructor(private db: any) {}

  async listChannels(siteId: string): Promise<SocialChannel[]> {
    return this.db.select().from(cmsSocialChannels).where(eq(cmsSocialChannels.siteId, siteId))
  }

  async createChannel(channel: SocialChannel): Promise<SocialChannel> {
    return (await this.db.insert(cmsSocialChannels).values(channel).returning())[0]
  }

  async deleteChannel(siteId: string, id: string) {
    return (await this.db.delete(cmsSocialChannels).where(and(eq(cmsSocialChannels.siteId, siteId), eq(cmsSocialChannels.id, id))).returning()).length > 0
  }

  async listPosts(siteId: string): Promise<SocialPost[]> {
    return this.db.select().from(cmsSocialPosts).where(eq(cmsSocialPosts.siteId, siteId))
  }

  async createPost(post: SocialPost): Promise<SocialPost> {
    return (await this.db.insert(cmsSocialPosts).values(post).returning())[0]
  }

  async updatePost(siteId: string, id: string, patch: Partial<SocialPost>): Promise<SocialPost | null> {
    return (await this.db.update(cmsSocialPosts).set(patch).where(and(eq(cmsSocialPosts.siteId, siteId), eq(cmsSocialPosts.id, id))).returning())[0] ?? null
  }

  async deletePost(siteId: string, id: string) {
    return (await this.db.delete(cmsSocialPosts).where(and(eq(cmsSocialPosts.siteId, siteId), eq(cmsSocialPosts.id, id))).returning()).length > 0
  }

  async publishNow(siteId: string, id: string): Promise<SocialPost | null> {
    return this.updatePost(siteId, id, { status: 'published', publishedAt: new Date() })
  }

  async listPublicFeed(siteId: string, limit = 20): Promise<SocialPost[]> {
    const size = Math.max(1, Math.min(100, Math.floor(limit) || 20))
    const [social, studio] = await Promise.all([
      this.db.select().from(cmsSocialPosts).where(and(eq(cmsSocialPosts.siteId, siteId), eq(cmsSocialPosts.status, 'published'))).orderBy(desc(cmsSocialPosts.publishedAt)).limit(size),
      this.db.select().from(cmsDocuments).where(and(eq(cmsDocuments.siteId, siteId), eq(cmsDocuments.entityUid, 'post'), eq(cmsDocuments.status, 'published'), isNull(cmsDocuments.deletedAt))).orderBy(desc(cmsDocuments.publishedAt)).limit(size),
    ])
    const ids = [...new Set<string>(studio.flatMap((row: any): string[] => {
      const id = mediaReferenceId((row.data as Record<string, unknown>)?.media)
      return id ? [id] : []
    }))]
    const mediaFilter = ids.length ? or(...ids.map((id: string) => eq(cmsMedia.id, id))) : undefined
    const records = mediaFilter
      ? await this.db.select({ id: cmsMedia.id, url: cmsMedia.url }).from(cmsMedia).where(and(eq(cmsMedia.siteId, siteId), mediaFilter, isNull(cmsMedia.deletedAt)))
      : []
    const mediaUrls = new Map<string, string>(records.map((item: any) => [String(item.id), String(item.url)]))
    const linked: SocialPost[] = studio.map((row: any) => {
      const post = instagramPostFromDocument(row, mediaUrls)
      return { id: post.id, siteId: post.siteId, channelId: '', body: post.caption, sourceUrl: post.permalink, status: post.status, publishedAt: post.publishedAt, entityUid: post.entityUid, documentId: post.documentId, platform: post.platform, mediaUrl: post.mediaUrl, imageUrl: post.mediaUrl }
    })
    return [...social, ...linked]
      .sort((a, b) => new Date(b.publishedAt ?? 0).getTime() - new Date(a.publishedAt ?? 0).getTime())
      .slice(0, size)
      .map((post) => ({ ...post, imageUrl: post.imageUrl ?? post.mediaUrl ?? null }))
  }
}
