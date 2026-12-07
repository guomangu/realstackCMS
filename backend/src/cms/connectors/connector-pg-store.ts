import { eq, and } from 'drizzle-orm'
import { cmsConnectors,cmsImportRuns,cmsFederatedItems } from '../../db/schema-connectors.js'
import { assertSafeConnectorUrl,type ConnectorRecord,type ImportRunRecord,type FederatedItem,type ConnectorStore } from './connector-store.js'
export class PgConnectorStore implements ConnectorStore{
 constructor(private db:any){}
 async listConnectors(siteId:string):Promise<ConnectorRecord[]>{return this.db.select().from(cmsConnectors).where(eq(cmsConnectors.siteId,siteId))}
 async upsertConnector(c:ConnectorRecord):Promise<ConnectorRecord>{if(c.id){const old=await this.db.select().from(cmsConnectors).where(eq(cmsConnectors.id,c.id));if(old[0])return(await this.db.update(cmsConnectors).set(c).where(eq(cmsConnectors.id,c.id)).returning())[0]}return(await this.db.insert(cmsConnectors).values(c).returning())[0]}
 async runImport(siteId:string,id:string,load:(url:string)=>Promise<FederatedItem[]>):Promise<ImportRunRecord>{const c=(await this.db.select().from(cmsConnectors).where(and(eq(cmsConnectors.siteId,siteId),eq(cmsConnectors.id,id),eq(cmsConnectors.active,true))))[0];if(!c)throw Error('Connector unavailable');const run:ImportRunRecord={id:randomUUID(),siteId,connectorId:id,status:'success',itemsImported:0,itemsSkipped:0};try{for(const item of await load(await assertSafeConnectorUrl(c.sourceUrl))){const old=await this.db.select().from(cmsFederatedItems).where(and(eq(cmsFederatedItems.connectorId,id),eq(cmsFederatedItems.externalId,item.externalId)));if(old[0]){run.itemsSkipped++;continue}await this.db.insert(cmsFederatedItems).values({siteId,connectorId:id,...item});run.itemsImported++}}catch(e){run.status='failed';run.error=String(e)}return(await this.db.insert(cmsImportRuns).values(run).returning())[0]}
 async listRuns(siteId:string):Promise<ImportRunRecord[]>{return this.db.select().from(cmsImportRuns).where(eq(cmsImportRuns.siteId,siteId))}
 async listFederatedItems(siteId:string,id:string):Promise<FederatedItem[]>{return this.db.select({externalId:cmsFederatedItems.externalId,payload:cmsFederatedItems.payload}).from(cmsFederatedItems).where(and(eq(cmsFederatedItems.siteId,siteId),eq(cmsFederatedItems.connectorId,id)))}
}
import { randomUUID } from 'node:crypto'
