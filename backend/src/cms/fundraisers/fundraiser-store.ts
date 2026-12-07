import{randomUUID}from'node:crypto'
export type Fundraiser={id:string;siteId:string;slug:string;title:string;goalCents:number;raisedCents:number;status:'draft'|'active'|'completed'}
export type Pledge={id:string;siteId:string;fundraiserId:string;supporterName:string;supporterEmail:string;amountCents:number;tierName?:string|null}
export interface FundraiserStore{listFundraisers(siteId:string):Promise<Fundraiser[]>;upsertFundraiser(f:Fundraiser):Promise<Fundraiser>;createPledge(p:Pledge):Promise<Pledge>;listPledges(siteId:string,fundraiserId:string):Promise<Pledge[]>}
export class InMemoryFundraiserStore implements FundraiserStore{
 fundraisers:Fundraiser[]=[];pledges:Pledge[]=[]
 async listFundraisers(s:string){return this.fundraisers.filter(x=>x.siteId===s)}
 async upsertFundraiser(f:Fundraiser){this.fundraisers=this.fundraisers.filter(x=>x.siteId!==f.siteId||x.slug!==f.slug);this.fundraisers.push(f);return f}
 async createPledge(p:Pledge){if(p.amountCents<=0)throw Error('Pledge amount must be positive');const f=this.fundraisers.find(x=>x.siteId===p.siteId&&x.id===p.fundraiserId&&x.status==='active');if(!f)throw Error('Fundraiser unavailable');f.raisedCents+=p.amountCents;if(f.raisedCents>=f.goalCents)f.status='completed';const x={...p,id:p.id||randomUUID(),supporterEmail:p.supporterEmail.trim().toLowerCase()};this.pledges.push(x);return x}
 async listPledges(s:string,id:string){return this.pledges.filter(x=>x.siteId===s&&x.fundraiserId===id)}
}
