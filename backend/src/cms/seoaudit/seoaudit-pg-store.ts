import{eq,and,desc}from'drizzle-orm';import{cmsSeoAudits}from'../../db/schema-seoaudit.js';import{analyzeHtml,type SeoAudit,type SeoAuditStore}from'./seoaudit-store.js'
export class PgSeoAuditStore implements SeoAuditStore{
 constructor(private db:any){}
 async runHtmlAudit(siteId:string,path:string,html:string):Promise<SeoAudit>{const result=analyzeHtml(html);return(await this.db.insert(cmsSeoAudits).values({siteId,path,...result}).returning())[0]}
 async listAudits(s:string,path?:string):Promise<SeoAudit[]>{return this.db.select().from(cmsSeoAudits).where(path?and(eq(cmsSeoAudits.siteId,s),eq(cmsSeoAudits.path,path)):eq(cmsSeoAudits.siteId,s)).orderBy(desc(cmsSeoAudits.createdAt))}
}
