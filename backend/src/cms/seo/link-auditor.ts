import type { SchemaRegistry } from '../registry/schema-registry.js'
import type { createDocumentService } from '../documents/document-service.js'
import type { PageStore } from '../pages/page-repo.js'
import type { RedirectStore } from './redirect-store.js'
type SourceType='page'|'document'
const pathOf=(v:string)=>{const clean=v.trim().split(/[?#]/)[0];return clean.startsWith('/')?clean:`/${clean}`}
const matches=(target:string,patterns:Set<string>)=>[...patterns].some(p=>p===target||new RegExp(`^${p.split('/').map(x=>x.startsWith(':')?'[^/]+':x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('/')}/?$`).test(target))
export async function auditSiteLinks(input:{siteId:string;registry:SchemaRegistry;service:ReturnType<typeof createDocumentService>;pages:PageStore;redirects?:RedirectStore}){
 const paths=new Set((await input.pages.listBySite(input.siteId)).map(p=>p.path)), docs:{entityUid:string;row:any}[]=[], issues:{sourceType:SourceType;sourceId:string;target:string;reason:string}[]=[];let checkedCount=0
 const redirs = input.redirects as { listBySite?: (id: string) => Promise<any[]>; list?: (id: string) => Promise<any[]> } | undefined
 for(const r of (redirs?.listBySite ? await redirs.listBySite(input.siteId) : redirs?.list ? await redirs.list(input.siteId) : [])){paths.add(r.sourcePath)}
 const schema=await input.registry.getSchema(input.siteId)
 for(const entity of schema.entityTypes){const rows=(await input.service.documents(input.siteId,entity.uid).findMany({limit:200,status:'published'})).items;for(const doc of rows){docs.push({entityUid:entity.uid,row:doc});if(entity.pathPattern)paths.add(entity.pathPattern.replace(':slug',String(doc.slug??doc.id)))}}
 const href=(sourceType:SourceType,sourceId:string,value:unknown)=>{if(typeof value!=='string'||!value.trim()||/^(https?:|mailto:|#|\/\/)/i.test(value))return;const target=pathOf(value);checkedCount++;if(!matches(target,paths))issues.push({sourceType,sourceId,target,reason:'target_not_found'})}
 const walk=async(value:unknown,sourceType:SourceType,sourceId:string):Promise<void>=>{if(Array.isArray(value)){for(const x of value)await walk(x,sourceType,sourceId);return}if(!value||typeof value!=='object')return;const o=value as Record<string,any>;if((o.type==='CtaButton'||o.type==='ui.cta_button'||o.type==='ContentCard'||o.type==='ui.content_card'||o.component==='CtaButton'||o.component==='ui.cta_button'||o.component==='ContentCard'||o.component==='ui.content_card')&&o.props?.href)href(sourceType,sourceId,o.props.href);if(o.docRef)await checkRef(o.docRef,sourceId);for(const v of Object.values(o))await walk(v,sourceType,sourceId)}
 const checkRef=async(ref:any,sourceId:string)=>{if(!ref?.entityUid||!ref?.documentId)return;checkedCount++;const doc=await input.service.documents(input.siteId,String(ref.entityUid)).findOne(String(ref.documentId),{status:'published'}).catch(()=>null);if(!doc)issues.push({sourceType:'document',sourceId,target:`${ref.entityUid}:${ref.documentId}`,reason:'document_not_found'})}
 for(const page of await input.pages.listBySite(input.siteId))await walk(page.tree??[],'page',page.id)
 for(const {row} of docs)await walk(row.data,'document',row.id)
 return {siteId:input.siteId,checkedCount,brokenCount:issues.length,issues}
}
