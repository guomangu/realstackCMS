import { Hono } from 'hono'
import { createHmac, timingSafeEqual } from 'node:crypto'
import { z } from 'zod'
import type { CommerceStore } from '../cms/commerce/commerce-store.js'
import type { SiteStore } from '../cms/admin/site-store.js'
import { ApiError } from '../lib/errors.js'
const Cart=z.object({cartToken:z.string().min(1),items:z.array(z.object({productId:z.string(),quantity:z.number().int().positive()})),couponCode:z.string().optional()})
export function createCommercePublicRouter(d:{commerce:CommerceStore;sites:SiteStore}):Hono { const r=new Hono()
 r.get('/api/v1/render/:siteSlug/products',async c=>{const s=await d.sites.findBySlug(c.req.param('siteSlug'));if(!s)throw new ApiError(404,'SITE_NOT_FOUND','Site introuvable.');return c.json({items:(await d.commerce.listProducts(s.id)).filter(p=>p.status==='published')})})
 r.post('/api/v1/render/:siteSlug/cart',async c=>{const s=await d.sites.findBySlug(c.req.param('siteSlug'));if(!s)throw new ApiError(404,'SITE_NOT_FOUND','Site introuvable.');const b=Cart.parse(await c.req.json()),cart=await d.commerce.mutateCart(s.id,b.cartToken,b.items,b.couponCode),subtotalCents=cart.items.reduce((n,i)=>n+i.priceCents*i.quantity,0);return c.json({cart,subtotalCents,totalCents:subtotalCents,currency:cart.currency})})
 r.post('/api/v1/render/:siteSlug/checkout',async c=>{const s=await d.sites.findBySlug(c.req.param('siteSlug'));if(!s)throw new ApiError(404,'SITE_NOT_FOUND','Site introuvable.');const b=z.object({cartToken:z.string(),email:z.string().email()}).parse(await c.req.json());return c.json(await d.commerce.createOrder(s.id,b.cartToken,b.email),201)})
 r.post('/api/v1/render/:siteSlug/webhooks/payment',async c=>{const raw=await c.req.text(),sig=c.req.header('x-commerce-signature')||'',expected=createHmac('sha256',process.env.COMMERCE_WEBHOOK_SECRET||'dev-commerce-secret').update(raw).digest('hex');try{if(!timingSafeEqual(Buffer.from(sig,'hex'),Buffer.from(expected,'hex')))throw Error()}catch{throw new ApiError(401,'INVALID_SIGNATURE','Invalid signature.')}const b=z.object({orderId:z.string(),status:z.enum(['paid','refunded','failed'])}).parse(JSON.parse(raw));await d.commerce.recordPaymentWebhook(b.orderId,b.status);return c.json({accepted:true})})
 return r }
