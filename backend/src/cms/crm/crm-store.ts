import { randomUUID } from 'node:crypto'
export type CrmContact = { id:string; siteId:string; email:string; name?:string|null; tags:string[]; tier?:string|null; status:'subscribed'|'unsubscribed'|'bounced'; unsubscribeToken:string; meta?:Record<string,unknown> }
export type NewsletterCampaign = { id:string; siteId:string; subject:string; bodyMarkdown:string; segmentTag?:string|null; status:'draft'|'scheduled'|'sent'; sentCount:number; sentAt?:Date|null }
export type EmailService = { send(input:{to:string;subject:string;bodyMarkdown:string;unsubscribeToken:string}):Promise<void> }
export interface CrmStore { subscribe(contact:CrmContact):Promise<CrmContact>; unsubscribeByToken(token:string):Promise<boolean>; listContacts(siteId:string):Promise<CrmContact[]>; createCampaign(campaign:NewsletterCampaign):Promise<NewsletterCampaign>; listCampaigns(siteId:string):Promise<NewsletterCampaign[]>; sendCampaign(siteId:string,id:string,emailService?:EmailService):Promise<NewsletterCampaign|null> }
export class InMemoryCrmStore implements CrmStore {
 contacts:CrmContact[]=[]; campaigns:NewsletterCampaign[]=[]
 async subscribe(c:CrmContact){const old=this.contacts.find(x=>x.siteId===c.siteId&&x.email.toLowerCase()===c.email.toLowerCase());if(old){Object.assign(old,c,{status:'subscribed'});return old}const value={...c,id:c.id||randomUUID(),unsubscribeToken:c.unsubscribeToken||randomUUID(),status:'subscribed' as const};this.contacts.push(value);return value}
 async unsubscribeByToken(token:string){const c=this.contacts.find(x=>x.unsubscribeToken===token);if(!c)return false;c.status='unsubscribed';return true}
 async listContacts(siteId:string){return this.contacts.filter(c=>c.siteId===siteId)}
 async createCampaign(c:NewsletterCampaign){this.campaigns.push(c);return c}
 async listCampaigns(siteId:string){return this.campaigns.filter(c=>c.siteId===siteId)}
 async sendCampaign(siteId:string,id:string,emailService?:EmailService){const c=this.campaigns.find(x=>x.siteId===siteId&&x.id===id);if(!c)return null;const recipients=this.contacts.filter(x=>x.siteId===siteId&&x.status==='subscribed'&&(!c.segmentTag||x.tags.includes(c.segmentTag)));for(const recipient of recipients)await emailService?.send({to:recipient.email,subject:c.subject,bodyMarkdown:c.bodyMarkdown,unsubscribeToken:recipient.unsubscribeToken});c.sentCount=recipients.length;c.sentAt=new Date();c.status='sent';return c}
}
