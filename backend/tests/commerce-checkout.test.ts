import test from 'node:test'
import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import { Hono } from 'hono'
import { InMemoryCommerceStore } from '../src/cms/commerce/commerce-store.js'
import { createCommercePublicRouter } from '../src/routes/cms-commerce-public.js'
import { createCommerceAdminRouter } from '../src/routes/cms-commerce-admin.js'
const sites:any={findBySlug:async()=>({id:'s',slug:'shop'})}
test('commerce product, cart, checkout and payment flows',async()=>{process.env.COMMERCE_WEBHOOK_SECRET='dev-commerce-secret';const commerce=new InMemoryCommerceStore(),app=new Hono();app.route('/',createCommercePublicRouter({commerce,sites}));app.route('/',createCommerceAdminRouter({commerce,sites}));
 let res=await app.request('/api/v1/admin/sites/shop/commerce/products',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({slug:'book',title:'Book',priceCents:1000,stock:2,status:'published'})});assert.equal(res.status,201);const product=(await res.json() as any)
 await commerce.upsertProduct({...product,id:'draft',slug:'hidden',status:'draft'});res=await app.request('/api/v1/render/shop/products');assert.equal((await res.json() as any).items.length,1)
 await app.request('/api/v1/admin/sites/shop/commerce/coupons',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({code:'SAVE',percentOff:20})})
 res=await app.request('/api/v1/render/shop/cart',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({cartToken:'t',items:[{productId:product.id,quantity:1}],couponCode:'SAVE'})});assert.equal((await res.json() as any).subtotalCents,1000)
 const orderRes=await app.request('/api/v1/render/shop/checkout',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({cartToken:'t',email:'a@b.test'})}),order=await orderRes.json() as any;assert.equal(order.totalCents,800)
 commerce.products[0].priceCents=9000;await assert.rejects(()=>commerce.mutateCart('s','overflow',[{productId:product.id,quantity:3}]))
 const body=JSON.stringify({orderId:order.id,status:'paid'}),signature=createHmac('sha256','dev-commerce-secret').update(body).digest('hex');res=await app.request('/api/v1/render/shop/webhooks/payment',{method:'POST',headers:{'content-type':'application/json','x-commerce-signature':signature},body});assert.equal(res.status,200);assert.equal((await commerce.listOrders('s'))[0].paymentStatus,'paid')
 res=await app.request('/api/v1/admin/sites/shop/commerce/orders');assert.equal((await res.json() as any).items.length,1)
})
