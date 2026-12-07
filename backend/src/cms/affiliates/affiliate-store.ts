import{randomUUID}from'node:crypto'
export type Affiliate={id:string;siteId:string;partnerName:string;partnerEmail:string;referralCode:string;commissionBps:number;status:'active'|'paused'}
export type Referral={id:string;siteId:string;affiliateId:string;orderRef:string;amountCents:number;commissionCents:number;status:'pending'|'approved'|'paid'}
export interface AffiliateStore{createAffiliate(a:Affiliate):Promise<Affiliate>;listAffiliates(siteId:string):Promise<Affiliate[]>;trackConversion(siteId:string,code:string,orderRef:string,amountCents:number):Promise<Referral>;listReferrals(siteId:string,affiliateId:string):Promise<Referral[]>;updateReferralStatus(siteId:string,id:string,status:Referral['status']):Promise<Referral|null>}
export class InMemoryAffiliateStore implements AffiliateStore{
 affiliates:Affiliate[]=[];referrals:Referral[]=[]
 async createAffiliate(a:Affiliate){const v={...a,id:a.id||randomUUID()};this.affiliates.push(v);return v}
 async listAffiliates(s:string){return this.affiliates.filter(a=>a.siteId===s)}
 async trackConversion(s:string,code:string,orderRef:string,amountCents:number){const a=this.affiliates.find(x=>x.siteId===s&&x.referralCode===code&&x.status==='active');if(!a)throw Error('Affiliate unavailable');const r:Referral={id:randomUUID(),siteId:s,affiliateId:a.id,orderRef,amountCents,commissionCents:Math.round(amountCents*a.commissionBps/10000),status:'pending'};this.referrals.push(r);return r}
 async listReferrals(s:string,id:string){return this.referrals.filter(r=>r.siteId===s&&r.affiliateId===id)}
 async updateReferralStatus(s:string,id:string,status:Referral['status']){const r=this.referrals.find(x=>x.siteId===s&&x.id===id);if(r)r.status=status;return r??null}
}
