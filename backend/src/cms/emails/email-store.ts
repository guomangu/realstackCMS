import{randomUUID}from'node:crypto'
export type EmailTemplate={id:string;siteId:string;slug:string;subject:string;htmlBody:string;textBody:string}
export type RenderedEmail={subject:string;html:string;text:string}
export interface EmailTemplateStore{listTemplates(siteId:string):Promise<EmailTemplate[]>;upsertTemplate(t:EmailTemplate):Promise<EmailTemplate>;preview(siteId:string,slug:string,vars:Record<string,string>):Promise<RenderedEmail>;send(siteId:string,slug:string,to:string,vars:Record<string,string>,deliver:(to:string,email:RenderedEmail)=>Promise<void>):Promise<RenderedEmail>}
const escape=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!)),render=(s:string,v:Record<string,string>,html:boolean)=>s.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g,(_,k:string)=>html?escape(String(v[k]??'')):String(v[k]??''))
export class InMemoryEmailTemplateStore implements EmailTemplateStore{
 templates:EmailTemplate[]=[]
 async listTemplates(s:string){return this.templates.filter(x=>x.siteId===s)}
 async upsertTemplate(t:EmailTemplate){const x={...t,id:t.id||randomUUID()};this.templates=this.templates.filter(a=>a.siteId!==x.siteId||a.slug!==x.slug);this.templates.push(x);return x}
 async preview(s:string,slug:string,vars:Record<string,string>){const t=this.templates.find(x=>x.siteId===s&&x.slug===slug);if(!t)throw Error('Email template not found');return{subject:render(t.subject,vars,false),html:render(t.htmlBody,vars,true),text:render(t.textBody,vars,false)}}
 async send(s:string,slug:string,to:string,vars:Record<string,string>,deliver:(to:string,email:RenderedEmail)=>Promise<void>){const email=await this.preview(s,slug,vars);await deliver(to,email);return email}
}
