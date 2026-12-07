import { Hono } from 'hono'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import type { CrmStore, EmailService as CrmEmailService } from '../cms/crm/crm-store.js'
import type { SiteStore } from '../cms/admin/site-store.js'
import { allowAllAuthorizer,type Authorizer } from '../cms/auth/authorizer.js'
import { ApiError } from '../lib/errors.js'
export function createCrmAdminRouter(d:{crm:CrmStore;sites:SiteStore;authorizer?:Authorizer;email?:CrmEmailService}):Hono {const r=new Hono(),a=d.authorizer??allowAllAuthorizer,site=async(slug:string)=>{const s=await d.sites.findBySlug(slug);if(!s)throw new ApiError(404,'SITE_NOT_FOUND','Site introuvable.');return s}
 r.get('/api/v1/admin/sites/:siteSlug/crm/contacts',async c=>{await a.authorize(c,'sites:read');const s=await site(c.req.param('siteSlug')),tag=c.req.query('tag');return c.json({items:(await d.crm.listContacts(s.id)).filter(x=>!tag||x.tags.includes(tag))})})
 r.post('/api/v1/admin/sites/:siteSlug/crm/contacts',async c=>{await a.authorize(c,'sites:write');const s=await site(c.req.param('siteSlug')),b=z.object({email:z.string().email(),name:z.string().optional(),tags:z.array(z.string()).default([])}).parse(await c.req.json());return c.json(await d.crm.subscribe({id:randomUUID(),siteId:s.id,...b,unsubscribeToken:randomUUID(),status:'subscribed'}),201)})
 r.get('/api/v1/admin/sites/:siteSlug/crm/campaigns',async c=>{await a.authorize(c,'sites:read');return c.json({items:await d.crm.listCampaigns((await site(c.req.param('siteSlug'))).id)})})
 r.post('/api/v1/admin/sites/:siteSlug/crm/campaigns',async c=>{await a.authorize(c,'sites:write');const s=await site(c.req.param('siteSlug')),b=z.object({subject:z.string(),bodyMarkdown:z.string(),segmentTag:z.string().optional()}).parse(await c.req.json());return c.json(await d.crm.createCampaign({id:randomUUID(),siteId:s.id,...b,status:'draft',sentCount:0}),201)})
 r.post('/api/v1/admin/sites/:siteSlug/crm/campaigns/:campaignId/send',async c=>{await a.authorize(c,'sites:write');const result=await d.crm.sendCampaign((await site(c.req.param('siteSlug'))).id,c.req.param('campaignId'),d.email);if(!result)throw new ApiError(404,'CAMPAIGN_NOT_FOUND','Campaign introuvable.');return c.json(result)})
 return r }
