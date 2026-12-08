import{createHash,randomBytes,timingSafeEqual}from'node:crypto'
export type ApiKey={id:string;siteId:string;name:string;keyPrefix:string;keyHash:string;scopes:string[];revoked:boolean;quotaPerMinute:number|null}
export type SafeApiKey=Omit<ApiKey,'keyHash'>
export interface ApiKeyStore{createKey(siteId:string,name:string,scopes:string[]):Promise<{key:SafeApiKey;secret:string}>;listKeys(siteId:string):Promise<SafeApiKey[]>;revokeKey(siteId:string,id:string):Promise<boolean>;verifyKey(secret:string):Promise<SafeApiKey|null>;updateQuota(siteId:string,id:string,quota:number|null):Promise<SafeApiKey|null>;recordUsage(siteId:string,metric:string,amount:number,periodMonth?:string):Promise<void>;getUsageSummary(siteId:string,periodMonth?:string):Promise<Record<string,number>>}
const hash=(s:string)=>createHash('sha256').update(s).digest('hex'),safe=({keyHash,...k}:ApiKey):SafeApiKey=>k
export class InMemoryApiKeyStore implements ApiKeyStore{
 keys:ApiKey[]=[];usage=new Map<string,number>()
 async createKey(siteId:string,name:string,scopes:string[]){const secret=`rsk_${randomBytes(24).toString('hex')}`,key:ApiKey={id:randomBytes(16).toString('hex'),siteId,name,keyPrefix:secret.slice(0,8),keyHash:hash(secret),scopes,revoked:false,quotaPerMinute:null};this.keys.push(key);return{key:safe(key),secret}}
 async listKeys(s:string){return this.keys.filter(k=>k.siteId===s).map(safe)}
 async revokeKey(s:string,id:string){const k=this.keys.find(x=>x.siteId===s&&x.id===id);if(k)k.revoked=true;return!!k}
 async updateQuota(s:string,id:string,quota:number|null){const k=this.keys.find(x=>x.siteId===s&&x.id===id);if(!k)return null;k.quotaPerMinute=quota;return safe(k)}
 async verifyKey(secret:string){const h=hash(secret),k=this.keys.find(x=>!x.revoked&&timingSafeEqual(Buffer.from(x.keyHash),Buffer.from(h)));return k?safe(k):null}
 async recordUsage(s:string,m:string,a:number,p=new Date().toISOString().slice(0,7)){const k=`${s}:${p}:${m}`;this.usage.set(k,(this.usage.get(k)||0)+Math.max(0,a))}
 async getUsageSummary(s:string,p=new Date().toISOString().slice(0,7)){return Object.fromEntries([...this.usage].filter(([k])=>k.startsWith(`${s}:${p}:`)).map(([k,v])=>[k.split(':')[2],v]))}
}
