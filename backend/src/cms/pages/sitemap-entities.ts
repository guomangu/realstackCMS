import type { SchemaRegistry } from '../registry/schema-registry.js'
import type { createDocumentService } from '../documents/document-service.js'
export async function sitemapEntityPaths(input: { siteId: string; registry: SchemaRegistry; service: ReturnType<typeof createDocumentService> }) {
 const entities=(await input.registry.getSchema(input.siteId)).entityTypes, paths:{path:string;lastmod?:string}[]=[]
 for(const entity of entities) if(entity.pathPattern) for(const doc of (await input.service.documents(input.siteId,entity.uid).findMany({limit:200,status:'published'})).items) paths.push({path:entity.pathPattern.replace(':slug',String(doc.slug??doc.id)),lastmod:typeof doc.updatedAt==='string'?doc.updatedAt.slice(0,10):undefined})
 return paths
}
