import { Hono } from 'hono'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import type { CrmStore } from '../cms/crm/crm-store.js'
import type { SiteStore } from '../cms/admin/site-store.js'
import { ApiError } from '../lib/errors.js'
export function createCrmPublicRouter(d:{crm:CrmStore;sites:SiteStore}):Hono {const r=new Hono()
 r.post('/api/v1/render/:siteSlug/newsletter/subscribe',async c=>{const s=await d.sites.findBySlug(c.req.param('siteSlug'));if(!s)throw new ApiError(404,'SITE_NOT_FOUND','Site introuvable.');const b=z.object({email:z.string().email(),name:z.string().optional(),tags:z.array(z.string()).optional()}).parse(await c.req.json()),contact=await d.crm.subscribe({id:randomUUID(),siteId:s.id,...b,tags:b.tags??[],unsubscribeToken:randomUUID(),status:'subscribed'});return c.json({subscribed:true,unsubscribeToken:contact.unsubscribeToken},201)})
 r.get('/api/v1/render/:siteSlug/newsletter/unsubscribe',async c=>{const ok=await d.crm.unsubscribeByToken(c.req.query('token')||'');return c.json({unsubscribed:ok})})
 return r }
