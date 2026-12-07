import{randomUUID}from'node:crypto'
export type Redirect={id:string;siteId:string;sourcePath:string;targetUrl:string;statusCode:number;active:boolean}
export function validateRedirectUrl(value:string){if(/^\s*(javascript|data):/i.test(value))throw Error('Unsafe redirect URL');const u=new URL(value,'https://local.invalid');if(!['http:','https:'].includes(u.protocol))throw Error('Unsafe redirect URL');return value}
export interface RedirectStore{listRedirects(siteId:string):Promise<Redirect[]>;upsertRedirect(r:Redirect):Promise<Redirect>;resolveRedirect(siteId:string,path:string):Promise<Redirect|null>;deleteRedirect(siteId:string,id:string):Promise<boolean>}
export class InMemoryRedirectStore implements RedirectStore{
 redirects:Redirect[]=[]
 async listRedirects(s:string){return this.redirects.filter(x=>x.siteId===s)}
 async upsertRedirect(r:Redirect){validateRedirectUrl(r.targetUrl);const x={...r,id:r.id||randomUUID()};this.redirects=this.redirects.filter(a=>a.siteId!==x.siteId||a.sourcePath!==x.sourcePath);this.redirects.push(x);return x}
 async resolveRedirect(s:string,path:string){return this.redirects.find(x=>x.siteId===s&&x.sourcePath===path&&x.active)??null}
 async deleteRedirect(s:string,id:string){const n=this.redirects.length;this.redirects=this.redirects.filter(x=>x.siteId!==s||x.id!==id);return this.redirects.length<n}
}
