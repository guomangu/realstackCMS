import{createHash,randomUUID,timingSafeEqual}from'node:crypto'
export type VaultLink={id:string;siteId:string;token:string;title:string;targetUrl:string;passcodeHash?:string|null;maxDownloads:number;downloads:number;expiresAt?:Date|null}
export type NewVaultLink=Omit<VaultLink,'passcodeHash'> & {passcode?:string|null}
export interface VaultStore{createLink(l:NewVaultLink):Promise<Omit<VaultLink,'passcodeHash'>>;listLinks(siteId:string):Promise<Omit<VaultLink,'passcodeHash'>[]>;accessLink(siteId:string,token:string,passcode?:string):Promise<string|null>}
const digest=(s:string)=>createHash('sha256').update(s).digest('hex'),equal=(a:string,b:string)=>timingSafeEqual(Buffer.from(a),Buffer.from(b))
export class InMemoryVaultStore implements VaultStore{
 links:VaultLink[]=[]
 async createLink(l:NewVaultLink){const {passcode,...rest}=l,x:VaultLink={...rest,id:l.id||randomUUID(),passcodeHash:passcode?digest(passcode):null};this.links.push(x);return this.public(x)}
 private public({passcodeHash,...l}:VaultLink){return l}
 async listLinks(s:string){return this.links.filter(x=>x.siteId===s).map(x=>this.public(x))}
 async accessLink(s:string,t:string,passcode=''){const l=this.links.find(x=>x.siteId===s&&x.token===t);if(!l||l.downloads>=l.maxDownloads||(l.expiresAt&&l.expiresAt<=new Date())||(l.passcodeHash&&!equal(l.passcodeHash,digest(passcode))))return null;l.downloads++;return l.targetUrl}
}
