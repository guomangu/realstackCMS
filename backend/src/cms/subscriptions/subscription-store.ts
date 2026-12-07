import { randomUUID } from 'node:crypto'
export type Plan={id:string;siteId:string;slug:string;name:string;interval:'month'|'year';priceCents:number;currency:string;features:unknown[];active:boolean}
export type Subscription={id:string;siteId:string;planId:string;customerEmail:string;status:'active'|'cancelled'|'past_due';currentPeriodEnd:Date}
export type Invoice={id:string;siteId:string;subscriptionId:string;invoiceNumber:string;amountCents:number;currency:string;status:'paid'|'open'|'void';issuedAt:Date}
export interface SubscriptionStore{listPlans(siteId:string):Promise<Plan[]>;upsertPlan(p:Plan):Promise<Plan>;subscribe(siteId:string,planId:string,email:string):Promise<Subscription>;cancelSubscription(siteId:string,id:string):Promise<Subscription|null>;listSubscriptions(siteId:string):Promise<Subscription[]>;listInvoices(siteId:string,id:string):Promise<Invoice[]>}
export class InMemorySubscriptionStore implements SubscriptionStore{
 plans:Plan[]=[];subscriptions:Subscription[]=[];invoices:Invoice[]=[]
 async listPlans(s:string){return this.plans.filter(x=>x.siteId===s)}
 async upsertPlan(p:Plan){this.plans=this.plans.filter(x=>x.siteId!==p.siteId||x.slug!==p.slug);this.plans.push(p);return p}
 async subscribe(siteId:string,planId:string,email:string){const p=this.plans.find(x=>x.siteId===siteId&&x.id===planId&&x.active);if(!p)throw Error('Plan unavailable');const end=new Date();end.setMonth(end.getMonth()+(p.interval==='year'?12:1));const s:Subscription={id:randomUUID(),siteId,planId,customerEmail:email,status:'active',currentPeriodEnd:end};this.subscriptions.push(s);this.invoices.push({id:randomUUID(),siteId,subscriptionId:s.id,invoiceNumber:randomUUID(),amountCents:p.priceCents,currency:p.currency,status:'open',issuedAt:new Date()});return s}
 async cancelSubscription(siteId:string,id:string){const s=this.subscriptions.find(x=>x.siteId===siteId&&x.id===id);if(s)s.status='cancelled';return s??null}
 async listSubscriptions(s:string){return this.subscriptions.filter(x=>x.siteId===s)}
 async listInvoices(s:string,id:string){return this.invoices.filter(x=>x.siteId===s&&x.subscriptionId===id)}
}
