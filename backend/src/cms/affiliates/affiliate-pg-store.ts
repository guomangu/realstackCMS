import{eq,and}from'drizzle-orm';import{cmsAffiliates,cmsReferrals}from'../../db/schema-affiliates.js';import type{AffiliateStore,Affiliate,Referral}from'./affiliate-store.js'
export class PgAffiliateStore implements AffiliateStore{
 constructor(private db:any){}
 async createAffiliate(a:Affiliate):Promise<Affiliate>{return(await this.db.insert(cmsAffiliates).values(a).returning())[0]}
 async listAffiliates(s:string):Promise<Affiliate[]>{return this.db.select().from(cmsAffiliates).where(eq(cmsAffiliates.siteId,s))}
 async trackConversion(s:string,code:string,orderRef:string,amountCents:number):Promise<Referral>{const a=(await this.db.select().from(cmsAffiliates).where(and(eq(cmsAffiliates.siteId,s),eq(cmsAffiliates.referralCode,code),eq(cmsAffiliates.status,'active'))))[0];if(!a)throw Error('Affiliate unavailable');return(await this.db.insert(cmsReferrals).values({siteId:s,affiliateId:a.id,orderRef,amountCents,commissionCents:Math.round(amountCents*a.commissionBps/10000)}).returning())[0]}
 async listReferrals(s:string,id:string):Promise<Referral[]>{return this.db.select().from(cmsReferrals).where(and(eq(cmsReferrals.siteId,s),eq(cmsReferrals.affiliateId,id)))}
 async updateReferralStatus(s:string,id:string,status:Referral['status']):Promise<Referral|null>{return(await this.db.update(cmsReferrals).set({status}).where(and(eq(cmsReferrals.siteId,s),eq(cmsReferrals.id,id))).returning())[0]??null}
}
