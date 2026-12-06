import type { CanvasStore } from '../canvas/canvas-store.js'
import type { TaxonomyStore } from '../canvas/taxonomy-store.js'
import type { Blueprint } from './blueprint.schema.js'
export type CanvasBlueprintDeps = { canvas?: CanvasStore; taxonomies?: TaxonomyStore }
export async function exportCanvasBlueprint(deps: CanvasBlueprintDeps, siteId: string) {
 const globalRegions=deps.canvas?(await deps.canvas.listRegions(siteId)).map(({slug,name,region,enabled,tree,visibilityRules})=>({slug,name,region,enabled,tree,visibilityRules})):undefined
 const taxonomies=deps.taxonomies?await Promise.all((await deps.taxonomies.list(siteId)).map(async t=>({uid:t.uid,name:t.name,description:t.description,terms:(await deps.taxonomies!.listTerms(siteId,t.id)).map(x=>({slug:x.slug,name:x.name,position:x.position}))}))):undefined
 return { ...(globalRegions?.length?{globalRegions}:{}),...(taxonomies?.length?{taxonomies}:{}) }
}
export async function applyCanvasBlueprint(deps: CanvasBlueprintDeps, bp: Blueprint, siteId: string) {
 if(deps.canvas) for(const region of bp.globalRegions??[]){const rows=await deps.canvas.listRegions(siteId), slug=String(region.slug??region.region??'header'), row=rows.find(x=>x.slug===slug||x.region===region.region); await deps.canvas.saveRegion(siteId,row?.id??null,{...region,slug})}
 if(deps.taxonomies) for(const taxonomy of bp.taxonomies??[]){const uid=String(taxonomy.uid), rows=await deps.taxonomies.list(siteId);let row=rows.find(x=>x.uid===uid);if(!row)row=await deps.taxonomies.create(siteId,{uid,name:String(taxonomy.name??uid),description:taxonomy.description as string});const terms=await deps.taxonomies.listTerms(siteId,row.id);for(const [i,t] of ((taxonomy.terms??[]) as Record<string,unknown>[]).entries())if(!terms.some(x=>x.slug===String(t.slug)))await deps.taxonomies.addTerm(siteId,row.id,{slug:String(t.slug),name:String(t.name??t.slug),position:Number(t.position??i)})}
}
