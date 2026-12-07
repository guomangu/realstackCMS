import{eq}from'drizzle-orm'
import{VisualFlowStore}from'./visual-flow-store.js'
import{cmsVisualFlowRuns,cmsVisualFlows}from'../../db/schema-visual-flows.js'
export class VisualFlowPgStore extends VisualFlowStore {
 constructor(readonly db:any){super()}
 async listFlows(siteId:string){return this.db.select().from(cmsVisualFlows).where(eq(cmsVisualFlows.siteId,siteId))}
 async getFlow(id:string){return(await this.db.select().from(cmsVisualFlows).where(eq(cmsVisualFlows.id,id)).limit(1))[0]||null}
 async createFlow(input:any){return(await this.db.insert(cmsVisualFlows).values(input).returning())[0]}
 async updateFlow(id:string,patch:any){return(await this.db.update(cmsVisualFlows).set({...patch,updatedAt:new Date()}).where(eq(cmsVisualFlows.id,id)).returning())[0]||null}
 async deleteFlow(id:string){return(await this.db.delete(cmsVisualFlows).where(eq(cmsVisualFlows.id,id)).returning()).length>0}
 async listRuns(flowId:string){return this.db.select().from(cmsVisualFlowRuns).where(eq(cmsVisualFlowRuns.flowId,flowId))}
 async recordRun(flowId:string,run:any){return(await this.db.insert(cmsVisualFlowRuns).values({flowId,status:run.status||'completed',trace:run.trace||[],error:run.error||null}).returning())[0]}
}
