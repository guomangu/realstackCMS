import { Hono } from 'hono'
import { z } from 'zod'
import { randomUUID } from 'node:crypto'
import type { CommerceStore } from '../cms/commerce/commerce-store.js'
import type { SiteStore } from '../cms/admin/site-store.js'
import { allowAllAuthorizer,type Authorizer } from '../cms/auth/authorizer.js'
import { ApiError } from '../lib/errors.js'
export function createCommerceAdminRouter(d:{commerce:CommerceStore;sites:SiteStore;authorizer?:Authorizer}):Hono {const r=new Hono(),a=d.authorizer??allowAllAuthorizer,site=async(slug:string)=>{const s=await d.sites.findBySlug(slug);if(!s)throw new ApiError(404,'SITE_NOT_FOUND','Site introuvable.');return s}
 r.get('/api/v1/admin/sites/:siteSlug/commerce/products',async c=>{await a.authorize(c,'sites:read');const s=await site(c.req.param('siteSlug'));return c.json({items:await d.commerce.listProducts(s.id)})})
 r.post('/api/v1/admin/sites/:siteSlug/commerce/products',async c=>{await a.authorize(c,'sites:write');const s=await site(c.req.param('siteSlug')),b=z.object({slug:z.string(),title:z.string(),description:z.string().optional(),priceCents:z.number().int().nonnegative(),currency:z.string().default('EUR'),stock:z.number().int().nonnegative(),sku:z.string().optional(),status:z.enum(['draft','published']).default('draft')}).parse(await c.req.json());return c.json(await d.commerce.upsertProduct({id:randomUUID(),siteId:s.id,...b}),201)})
 r.post('/api/v1/admin/sites/:siteSlug/commerce/coupons',async c=>{await a.authorize(c,'sites:write');const s=await site(c.req.param('siteSlug')),b=z.object({code:z.string(),percentOff:z.number().min(0).max(100),active:z.boolean().default(true)}).parse(await c.req.json());return c.json(await d.commerce.createCoupon({id:randomUUID(),siteId:s.id,...b}),201)})
 r.get('/api/v1/admin/sites/:siteSlug/commerce/orders',async c=>{await a.authorize(c,'sites:read');return c.json({items:await d.commerce.listOrders((await site(c.req.param('siteSlug'))).id)})})
 r.patch('/api/v1/admin/sites/:siteSlug/commerce/orders/:orderId',async c=>{await a.authorize(c,'sites:write');const b=z.object({status:z.enum(['pending','confirmed','fulfilled','cancelled'])}).parse(await c.req.json()),o=await d.commerce.updateOrderStatus((await site(c.req.param('siteSlug'))).id,c.req.param('orderId'),b.status);if(!o)throw new ApiError(404,'ORDER_NOT_FOUND','Order introuvable.');return c.json(o)})
 return r }
