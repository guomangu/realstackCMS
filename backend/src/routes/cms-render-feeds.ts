import { Hono } from 'hono'
import type { SiteStore } from '../cms/admin/site-store.js'
import type { SchemaRegistry } from '../cms/registry/schema-registry.js'
import type { createDocumentService } from '../cms/documents/document-service.js'
import { ApiError } from '../lib/errors.js'
import { buildSiteFeeds } from '../cms/pages/feeds.js'
export function createRenderFeedsRouter(d:{sites:SiteStore;registry:SchemaRegistry;service:ReturnType<typeof createDocumentService>}){
 const r=new Hono()
 const feed=async(slug:string)=>{const site=await d.sites.findBySlug(slug);if(!site)throw new ApiError(404,'SITE_NOT_FOUND','Site not found');return buildSiteFeeds({site,registry:d.registry,service:d.service})}
 r.get('/api/v1/render/:siteSlug/feed.xml',async c=>c.body((await feed(c.req.param('siteSlug'))).rss,200,{'content-type':'application/rss+xml; charset=utf-8'}))
 r.get('/api/v1/render/:siteSlug/feed.json',async c=>c.body((await feed(c.req.param('siteSlug'))).json,200,{'content-type':'application/feed+json; charset=utf-8'}))
 return r
}
