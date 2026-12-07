import{eq,and}from'drizzle-orm';import{cmsEmailTemplates}from'../../db/schema-emails.js';import{InMemoryEmailTemplateStore,type EmailTemplateStore,type EmailTemplate, type RenderedEmail}from'./email-store.js'
export class PgEmailTemplateStore implements EmailTemplateStore{
 constructor(private db:any){}
 async listTemplates(s:string):Promise<EmailTemplate[]>{return this.db.select().from(cmsEmailTemplates).where(eq(cmsEmailTemplates.siteId,s))}
 async upsertTemplate(t:EmailTemplate):Promise<EmailTemplate>{const x=await this.db.select().from(cmsEmailTemplates).where(and(eq(cmsEmailTemplates.siteId,t.siteId),eq(cmsEmailTemplates.slug,t.slug)));if(x[0])return(await this.db.update(cmsEmailTemplates).set({...t,updatedAt:new Date()}).where(eq(cmsEmailTemplates.id,x[0].id)).returning())[0];return(await this.db.insert(cmsEmailTemplates).values(t).returning())[0]}
 async preview(s:string,slug:string,v:Record<string,string>):Promise<RenderedEmail>{const m=new InMemoryEmailTemplateStore();m.templates=await this.listTemplates(s);return m.preview(s,slug,v)}
 async send(s:string,slug:string,to:string,v:Record<string,string>,deliver:(to:string,email:RenderedEmail)=>Promise<void>){const email=await this.preview(s,slug,v);await deliver(to,email);return email}
}
