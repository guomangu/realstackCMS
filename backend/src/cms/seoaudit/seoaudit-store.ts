import{randomUUID}from'node:crypto'
export type SeoAudit={id:string;siteId:string;path:string;score:number;issues:string[];createdAt?:Date}
export function analyzeHtml(html:string){const issues:string[]=[];if(!/<title(?:\s[^>]*)?>[\s\S]*?\S[\s\S]*?<\/title>/i.test(html))issues.push('missing_title');if(!/<h1(?:\s[^>]*)?>[\s\S]*?\S[\s\S]*?<\/h1>/i.test(html))issues.push('missing_h1');if([...html.matchAll(/<img\b[^>]*>/gi)].some(([img])=>!/(?:^|\s)alt\s*=\s*(['"])[\s\S]*?\1/i.test(img)))issues.push('img_missing_alt');return{score:Math.max(0,100-issues.length*30),issues}}
export interface SeoAuditStore{runHtmlAudit(siteId:string,path:string,html:string):Promise<SeoAudit>;listAudits(siteId:string,path?:string):Promise<SeoAudit[]>}
export class InMemorySeoAuditStore implements SeoAuditStore{
 audits:SeoAudit[]=[]
 async runHtmlAudit(siteId:string,path:string,html:string){const result=analyzeHtml(html),a={id:randomUUID(),siteId,path,...result,createdAt:new Date()};this.audits.push(a);return a}
 async listAudits(s:string,path?:string){return this.audits.filter(x=>x.siteId===s&&(!path||x.path===path)).sort((a,b)=>(b.createdAt?.getTime()||0)-(a.createdAt?.getTime()||0))}
}
