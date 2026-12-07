import { eq, and } from 'drizzle-orm'
import { cmsCrmContacts, cmsNewsletters } from '../../db/schema-crm.js'
import type { CrmContact, NewsletterCampaign, CrmStore, EmailService } from './crm-store.js'
export class PgCrmStore implements CrmStore {
 constructor(private db:any){}
 async subscribe(c:CrmContact):Promise<CrmContact>{const old=await this.db.select().from(cmsCrmContacts).where(and(eq(cmsCrmContacts.siteId,c.siteId),eq(cmsCrmContacts.email,c.email)));if(old[0])return(await this.db.update(cmsCrmContacts).set({...c,status:'subscribed'}).where(eq(cmsCrmContacts.id,old[0].id)).returning())[0];return(await this.db.insert(cmsCrmContacts).values({...c,status:'subscribed'}).returning())[0]}
 async unsubscribeByToken(token:string){return (await this.db.update(cmsCrmContacts).set({status:'unsubscribed'}).where(eq(cmsCrmContacts.unsubscribeToken,token)).returning()).length>0}
 async listContacts(siteId:string):Promise<CrmContact[]>{return this.db.select().from(cmsCrmContacts).where(eq(cmsCrmContacts.siteId,siteId))}
 async createCampaign(c:NewsletterCampaign):Promise<NewsletterCampaign>{return(await this.db.insert(cmsNewsletters).values(c).returning())[0]}
 async listCampaigns(siteId:string):Promise<NewsletterCampaign[]>{return this.db.select().from(cmsNewsletters).where(eq(cmsNewsletters.siteId,siteId))}
 async sendCampaign(siteId:string,id:string,emailService?:EmailService):Promise<NewsletterCampaign|null>{const c=(await this.db.select().from(cmsNewsletters).where(and(eq(cmsNewsletters.siteId,siteId),eq(cmsNewsletters.id,id))))[0];if(!c)return null;const recipients=(await this.listContacts(siteId)).filter(x=>x.status==='subscribed'&&(!c.segmentTag||x.tags.includes(c.segmentTag)));for(const r of recipients)await emailService?.send({to:r.email,subject:c.subject,bodyMarkdown:c.bodyMarkdown,unsubscribeToken:r.unsubscribeToken});return(await this.db.update(cmsNewsletters).set({status:'sent',sentCount:recipients.length,sentAt:new Date()}).where(eq(cmsNewsletters.id,id)).returning())[0]}
}
