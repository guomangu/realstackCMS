import {eq,and} from 'drizzle-orm';import {cmsPlans,cmsSubscriptions,cmsInvoices} from '../../db/schema-subscriptions.js';import type {SubscriptionStore,Plan,Subscription,Invoice} from './subscription-store.js'
export class PgSubscriptionStore implements SubscriptionStore{
 constructor(private db:any){}
 async listPlans(s:string):Promise<Plan[]>{return this.db.select().from(cmsPlans).where(eq(cmsPlans.siteId,s))}
 async upsertPlan(p:Plan):Promise<Plan>{const x=await this.db.select().from(cmsPlans).where(and(eq(cmsPlans.siteId,p.siteId),eq(cmsPlans.slug,p.slug)));if(x[0])return(await this.db.update(cmsPlans).set(p).where(eq(cmsPlans.id,x[0].id)).returning())[0];return(await this.db.insert(cmsPlans).values(p).returning())[0]}
 async subscribe(siteId:string,planId:string,email:string):Promise<Subscription>{const p=(await this.db.select().from(cmsPlans).where(and(eq(cmsPlans.siteId,siteId),eq(cmsPlans.id,planId),eq(cmsPlans.active,true))))[0];if(!p)throw Error('Plan unavailable');const end=new Date();end.setMonth(end.getMonth()+(p.interval==='year'?12:1));const s=(await this.db.insert(cmsSubscriptions).values({siteId,planId,customerEmail:email,currentPeriodEnd:end}).returning())[0];await this.db.insert(cmsInvoices).values({siteId,subscriptionId:s.id,invoiceNumber:randomUUID(),amountCents:p.priceCents,currency:p.currency,status:'open'});return s}
 async cancelSubscription(s:string,id:string):Promise<Subscription|null>{return(await this.db.update(cmsSubscriptions).set({status:'cancelled'}).where(and(eq(cmsSubscriptions.siteId,s),eq(cmsSubscriptions.id,id))).returning())[0]??null}
 async listSubscriptions(s:string):Promise<Subscription[]>{return this.db.select().from(cmsSubscriptions).where(eq(cmsSubscriptions.siteId,s))}
 async listInvoices(s:string,id:string):Promise<Invoice[]>{return this.db.select().from(cmsInvoices).where(and(eq(cmsInvoices.siteId,s),eq(cmsInvoices.subscriptionId,id)))}
}
import {randomUUID} from 'node:crypto'
