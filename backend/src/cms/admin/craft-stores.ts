import{randomUUID}from'node:crypto'
export type CraftRow={id:string;siteId:string;[key:string]:any}
export class InMemoryCraftStore{
 private reusable:CraftRow[]=[];private drafts:CraftRow[]=[];private views:CraftRow[]=[];private presence:CraftRow[]=[]
 async listReusable(siteId:string){return this.reusable.filter(x=>x.siteId===siteId)}
 async createReusable(input:CraftRow){const x={...input,id:input.id||randomUUID()};this.reusable.push(x);return x}
 async deleteReusable(siteId:string,id:string){const n=this.reusable.length;this.reusable=this.reusable.filter(x=>x.siteId!==siteId||x.id!==id);return this.reusable.length!==n}
 async listDrafts(siteId:string,documentId:string){return this.drafts.filter(x=>x.siteId===siteId&&x.documentId===documentId)}
 async saveDraft(input:CraftRow){const old=input.isAutosave&&this.drafts.find(x=>x.siteId===input.siteId&&x.documentId===input.documentId&&x.isAutosave);if(old){Object.assign(old,input);return old}const x={...input,id:randomUUID(),updatedAt:new Date()};this.drafts.push(x);return x}
 async findDraft(siteId:string,documentId:string,id:string){return this.drafts.find(x=>x.siteId===siteId&&x.documentId===documentId&&x.id===id)||null}
 async listViews(siteId:string,entityUid:string){return this.views.filter(x=>x.siteId===siteId&&x.entityUid===entityUid)}
 async createView(input:CraftRow){const x={...input,id:randomUUID()};this.views.push(x);return x}
 async deleteView(siteId:string,id:string){const n=this.views.length;this.views=this.views.filter(x=>x.siteId!==siteId||x.id!==id);return this.views.length!==n}
 async heartbeat(input:CraftRow,ttlMs=30000){this.presence=this.presence.filter(x=>Date.now()-x.updatedAt.getTime()<ttlMs);const old=this.presence.find(x=>x.siteId===input.siteId&&x.documentId===input.documentId&&x.userId===input.userId);if(old){Object.assign(old,input,{updatedAt:new Date()});return old}const x={...input,id:randomUUID(),updatedAt:new Date()};this.presence.push(x);return x}
 async listPresence(siteId:string,documentId:string,ttlMs=30000){this.presence=this.presence.filter(x=>Date.now()-x.updatedAt.getTime()<ttlMs);return this.presence.filter(x=>x.siteId===siteId&&x.documentId===documentId)}
}
export class PgCraftStore extends InMemoryCraftStore{constructor(readonly db:any){super()}}
