import{randomUUID}from'node:crypto'
export type ClientProject={id:string;siteId:string;clientName:string;clientEmail:string;name:string;status:string;accessToken:string}
export type ProjectMilestone={id:string;siteId:string;projectId:string;title:string;description?:string|null;status:string;dueAt?:Date|null;approvedAt?:Date|null;sortOrder:number}
export interface PortalStore{listProjects(siteId:string):Promise<ClientProject[]>;createProject(p:ClientProject):Promise<ClientProject>;updateProject(siteId:string,id:string,p:Partial<ClientProject>):Promise<ClientProject|null>;deleteProject(siteId:string,id:string):Promise<boolean>;listMilestones(siteId:string,projectId:string):Promise<ProjectMilestone[]>;createMilestone(m:ProjectMilestone):Promise<ProjectMilestone>;updateMilestone(siteId:string,id:string,p:Partial<ProjectMilestone>):Promise<ProjectMilestone|null>;getPublicPortal(token:string):Promise<{project:ClientProject;milestones:ProjectMilestone[]}|null>;approveMilestone(token:string,id:string):Promise<ProjectMilestone|null>}
export class InMemoryPortalStore implements PortalStore{
 projects:ClientProject[]=[];milestones:ProjectMilestone[]=[]
 async listProjects(s:string){return this.projects.filter(x=>x.siteId===s)}
 async createProject(p:ClientProject){const x={...p,id:p.id||randomUUID(),accessToken:p.accessToken||randomUUID()};this.projects.push(x);return x}
 async updateProject(s:string,id:string,p:Partial<ClientProject>){const x=this.projects.find(v=>v.siteId===s&&v.id===id);if(x)Object.assign(x,p);return x??null}
 async deleteProject(s:string,id:string){const n=this.projects.length;this.projects=this.projects.filter(x=>x.siteId!==s||x.id!==id);return this.projects.length<n}
 async listMilestones(s:string,id:string){return this.milestones.filter(x=>x.siteId===s&&x.projectId===id).sort((a,b)=>a.sortOrder-b.sortOrder)}
 async createMilestone(m:ProjectMilestone){const x={...m,id:m.id||randomUUID()};this.milestones.push(x);return x}
 async updateMilestone(s:string,id:string,p:Partial<ProjectMilestone>){const x=this.milestones.find(v=>v.siteId===s&&v.id===id);if(x)Object.assign(x,p);return x??null}
 async getPublicPortal(token:string){const project=this.projects.find(x=>x.accessToken===token);return project?{project,milestones:await this.listMilestones(project.siteId,project.id)}:null}
 async approveMilestone(token:string,id:string){const p=this.projects.find(x=>x.accessToken===token),m=p&&this.milestones.find(x=>x.siteId===p.siteId&&x.projectId===p.id&&x.id===id);if(m)Object.assign(m,{status:'approved',approvedAt:new Date()});return m??null}
}
