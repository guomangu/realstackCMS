import type { SiteDef } from '../registry/registry.types.js'
import type { SchemaRegistry } from '../registry/schema-registry.js'
import type { createDocumentService } from '../documents/document-service.js'
const esc=(x:unknown)=>String(x??'').replace(/[<>&'\"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;',"'":'&apos;','\"':'&quot;'}[c]!))
export async function buildSiteFeeds(input:{site:SiteDef;registry:SchemaRegistry;service:ReturnType<typeof createDocumentService>}){
 const schema=await input.registry.getSchema(input.site.id), base=input.site.domain?`https://${input.site.domain}`:`/s/${input.site.slug}`, rows:{title:string;url:string;summary:string;updatedAt?:string}[]=[]
 for(const entity of schema.entityTypes) if(entity.pathPattern) for(const doc of (await input.service.documents(input.site.id,entity.uid).findMany({limit:200,status:'published'})).items){const title=String(doc.data.title??doc.data.name??doc.slug??entity.displayName);rows.push({title,url:`${base}${entity.pathPattern.replace(':slug',String(doc.slug??doc.id))}`,summary:String(doc.data.excerpt??doc.data.description??''),updatedAt:typeof doc.updatedAt==='string'?doc.updatedAt:undefined})}
 const rss=`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${esc(input.site.name)}</title><link>${esc(base)}</link><description>${esc(input.site.name)} feed</description>${rows.map(x=>`<item><title>${esc(x.title)}</title><link>${esc(x.url)}</link><guid>${esc(x.url)}</guid>${x.summary?`<description>${esc(x.summary)}</description>`:''}${x.updatedAt?`<pubDate>${esc(x.updatedAt)}</pubDate>`:''}</item>`).join('')}</channel></rss>`
 const json={version:'https://jsonfeed.org/version/1.1',title:input.site.name,home_page_url:base,feed_url:`${input.site.domain?base:''}/api/v1/render/${input.site.slug}/feed.json`,items:rows.map(x=>({id:x.url,url:x.url,title:x.title,content_text:x.summary||undefined,date_modified:x.updatedAt}))}
 return {rss,json:JSON.stringify(json)}
}
