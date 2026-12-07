import{randomUUID}from'node:crypto'
export type ScheduledPost={id:string;siteId:string;title:string;channel:'web'|'newsletter'|'social';payload:Record<string,unknown>;scheduledFor:Date;status:'queued'|'published'|'cancelled'}
export interface SchedulerStore{listScheduled(siteId:string):Promise<ScheduledPost[]>;schedulePost(p:ScheduledPost):Promise<ScheduledPost>;publishNow(siteId:string,id:string):Promise<ScheduledPost|null>;cancelPost(siteId:string,id:string):Promise<ScheduledPost|null>}
export class InMemorySchedulerStore implements SchedulerStore{
 posts:ScheduledPost[]=[]
 async listScheduled(s:string){return this.posts.filter(x=>x.siteId===s&&x.status==='queued').sort((a,b)=>a.scheduledFor.getTime()-b.scheduledFor.getTime())}
 async schedulePost(p:ScheduledPost){const x={...p,id:p.id||randomUUID(),status:'queued' as const};this.posts.push(x);return x}
 async publishNow(s:string,id:string){const p=this.posts.find(x=>x.siteId===s&&x.id===id&&x.status==='queued');if(p)p.status='published';return p??null}
 async cancelPost(s:string,id:string){const p=this.posts.find(x=>x.siteId===s&&x.id===id&&x.status==='queued');if(p)p.status='cancelled';return p??null}
}
