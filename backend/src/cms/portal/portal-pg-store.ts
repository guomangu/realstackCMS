import{randomUUID}from'node:crypto'
import{eq,and,asc}from'drizzle-orm';import{cmsClientProjects,cmsProjectMilestones}from'../../db/schema-portal.js';import type{PortalStore,ClientProject,ProjectMilestone}from'./portal-store.js'
export class PgPortalStore implements PortalStore{
 constructor(private db:any){}
 async listProjects(s:string):Promise<ClientProject[]>{return this.db.select().from(cmsClientProjects).where(eq(cmsClientProjects.siteId,s))}
 async createProject(p:ClientProject):Promise<ClientProject>{return(await this.db.insert(cmsClientProjects).values({...p,accessToken:p.accessToken||randomUUID()}).returning())[0]}
 async updateProject(s:string,id:string,p:Partial<ClientProject>):Promise<ClientProject|null>{return(await this.db.update(cmsClientProjects).set(p).where(and(eq(cmsClientProjects.siteId,s),eq(cmsClientProjects.id,id))).returning())[0]??null}
 async deleteProject(s:string,id:string){return(await this.db.delete(cmsClientProjects).where(and(eq(cmsClientProjects.siteId,s),eq(cmsClientProjects.id,id))).returning()).length>0}
 async listMilestones(s:string,id:string):Promise<ProjectMilestone[]>{return this.db.select().from(cmsProjectMilestones).where(and(eq(cmsProjectMilestones.siteId,s),eq(cmsProjectMilestones.projectId,id))).orderBy(asc(cmsProjectMilestones.sortOrder))}
 async createMilestone(m:ProjectMilestone):Promise<ProjectMilestone>{return(await this.db.insert(cmsProjectMilestones).values(m).returning())[0]}
 async updateMilestone(s:string,id:string,p:Partial<ProjectMilestone>):Promise<ProjectMilestone|null>{return(await this.db.update(cmsProjectMilestones).set(p).where(and(eq(cmsProjectMilestones.siteId,s),eq(cmsProjectMilestones.id,id))).returning())[0]??null}
 async getPublicPortal(token:string){const project=(await this.db.select().from(cmsClientProjects).where(eq(cmsClientProjects.accessToken,token)))[0];return project?{project,milestones:await this.listMilestones(project.siteId,project.id)}:null}
 async approveMilestone(token:string,id:string):Promise<ProjectMilestone|null>{const p=(await this.db.select().from(cmsClientProjects).where(eq(cmsClientProjects.accessToken,token)))[0];if(!p)return null;return(await this.db.update(cmsProjectMilestones).set({status:'approved',approvedAt:new Date()}).where(and(eq(cmsProjectMilestones.siteId,p.siteId),eq(cmsProjectMilestones.projectId,p.id),eq(cmsProjectMilestones.id,id))).returning())[0]??null}
}
