import{eq,and,asc}from'drizzle-orm';import{cmsStatusComponents,cmsStatusIncidents,cmsStatusUpdates}from'../../db/schema-status-page.js';import type{StatusStore,StatusComponent,StatusIncident,StatusUpdate}from'./status-store.js'
export class PgStatusStore implements StatusStore{
 constructor(private db:any){}
 async listComponents(s:string):Promise<StatusComponent[]>{return this.db.select().from(cmsStatusComponents).where(eq(cmsStatusComponents.siteId,s)).orderBy(asc(cmsStatusComponents.sortOrder))}
 async createComponent(c:StatusComponent):Promise<StatusComponent>{return(await this.db.insert(cmsStatusComponents).values(c).returning())[0]}
 async updateComponent(s:string,id:string,p:Partial<StatusComponent>):Promise<StatusComponent|null>{return(await this.db.update(cmsStatusComponents).set(p).where(and(eq(cmsStatusComponents.siteId,s),eq(cmsStatusComponents.id,id))).returning())[0]??null}
 async deleteComponent(s:string,id:string){return(await this.db.delete(cmsStatusComponents).where(and(eq(cmsStatusComponents.siteId,s),eq(cmsStatusComponents.id,id))).returning()).length>0}
 async listIncidents(s:string):Promise<StatusIncident[]>{const incidents=await this.db.select().from(cmsStatusIncidents).where(eq(cmsStatusIncidents.siteId,s));return Promise.all(incidents.map(async(i:any)=>({...i,updates:await this.db.select().from(cmsStatusUpdates).where(eq(cmsStatusUpdates.incidentId,i.id))})))}
 async createIncident(i:StatusIncident):Promise<StatusIncident>{const{updates,...v}=i;return(await this.db.insert(cmsStatusIncidents).values(v).returning())[0]}
 async updateIncident(s:string,id:string,p:Partial<StatusIncident>):Promise<StatusIncident|null>{return(await this.db.update(cmsStatusIncidents).set(p).where(and(eq(cmsStatusIncidents.siteId,s),eq(cmsStatusIncidents.id,id))).returning())[0]??null}
 async addIncidentUpdate(u:StatusUpdate):Promise<StatusUpdate>{return(await this.db.insert(cmsStatusUpdates).values(u).returning())[0]}
 async getPublicStatus(s:string){const components=await this.listComponents(s),incidents=await this.listIncidents(s);return{components,incidents,status:incidents.some(i=>i.status!=='resolved'&&i.status!=='closed')?'degraded':'operational'}}
}
