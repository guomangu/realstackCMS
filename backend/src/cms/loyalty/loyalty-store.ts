import{createHash}from'node:crypto'
export class LoyaltyStore {
 private cards=new Map<string,any>();private ledger:any[]=[]
 async listGiftCards(siteId:string){return [...this.cards.values()].filter(x=>x.siteId===siteId).map(({codeHash,...x})=>x)}
 async createGiftCard(siteId:string,code:string,balanceCents:number){const codeHash=createHash('sha256').update(code).digest('hex');if(this.cards.has(codeHash))throw Error('Gift card already exists');const x={id:crypto.randomUUID(),siteId,codeHash,balanceCents,status:'active'};this.cards.set(codeHash,x);return {id:x.id,siteId,code,balanceCents,status:x.status}}
 async redeemGiftCard(code:string,amountCents:number){const hash=createHash('sha256').update(code).digest('hex'),x=this.cards.get(hash);if(!x||x.status!=='active'||amountCents<=0||x.balanceCents<amountCents)return false;x.balanceCents-=amountCents;if(!x.balanceCents)x.status='redeemed';return true}
 async getAccount(siteId:string,account:string){return {siteId,account,points:this.ledger.filter(x=>x.siteId===siteId&&x.account===account).reduce((n,x)=>n+x.points,0)}}
 async adjustPoints(siteId:string,account:string,points:number,reason='adjustment'){const x={id:crypto.randomUUID(),siteId,account,points,reason};this.ledger.push(x);return x}
 async listLedger(siteId:string,account?:string){return this.ledger.filter(x=>x.siteId===siteId&&(!account||x.account===account))}
}
