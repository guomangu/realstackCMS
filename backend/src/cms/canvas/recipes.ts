import { ApiError } from '../../lib/errors.js'
import { RECIPE_CATALOG } from './recipe-catalog.js'
import type { CmsContext } from '../cms-context.js'
import type { TaxonomyStore } from './taxonomy-store.js'
const actor = { type: 'system' as const, id: 'recipe', scopes: ['*'] }
const recipeCardSlots = (fields: Record<string, unknown>[]) => {
 const field = (item: Record<string, unknown>, widget: 'title' | 'paragraph' | 'tag_status') => ({ id: `recipe-${String(item.name)}`, kind: 'field' as const, path: String(item.name), widget })
 const header = fields.find((item) => item.fieldType === 'string' && typeof item.name === 'string')
 const body = fields.find((item) => item.fieldType === 'text' && typeof item.name === 'string') ?? fields.find((item) => item !== header && ['string', 'number'].includes(String(item.fieldType)) && typeof item.name === 'string')
 const tags = fields.filter((item) => ['taxonomy', 'boolean', 'date'].includes(String(item.fieldType)) && typeof item.name === 'string')
 return { ...(header ? { header: [field(header, 'title')] } : {}), ...(body ? { body: [field(body, 'paragraph')] } : {}), ...(tags.length ? { tags: tags.map((item) => field(item, 'tag_status')) } : {}) }
}
export async function applyRecipe(deps: CmsContext & { taxonomies: TaxonomyStore }, siteSlug: string, recipeId: string) {
 const recipe=RECIPE_CATALOG.find(x=>x.id===recipeId); if(!recipe) throw new ApiError(404,'RECIPE_NOT_FOUND','Recipe not found')
 const site=await deps.sites.findBySlug(siteSlug); if(!site) throw new ApiError(404,'SITE_NOT_FOUND','Site not found')
 const created={taxonomies:0,terms:0,entities:0,views:0,cards:0,pages:0,regions:0,documents:0}
 let taxonomy=(await deps.taxonomies.list(site.id)).find(x=>x.uid===recipe.taxonomy)
 if(!taxonomy){taxonomy=await deps.taxonomies.create(site.id,{uid:recipe.taxonomy,name:recipe.taxonomy});created.taxonomies++}
 const terms=await deps.taxonomies.listTerms(site.id,taxonomy.id)
 for(const slug of recipe.terms) if(!terms.some(x=>x.slug===slug)){await deps.taxonomies.addTerm(site.id,taxonomy.id,{slug,name:slug,position:terms.length+created.terms});created.terms++}
 let entity=await deps.entities.findByUid(site.id,recipe.entityUid)
 if(!entity){entity=await deps.schemaService.createEntity(site.id,{uid:recipe.entityUid,displayName:recipe.title,singularName:recipe.title,pluralName:recipe.title,slugField:'slug',draftAndPublish:true,pathPattern:recipe.path},recipe.fields as any);created.entities++}
 const cardExists=await deps.cards.findByUid(site.id,recipe.card)
 await deps.cards.upsert(site.id,{uid:recipe.card,name:recipe.title,entityUid:recipe.entityUid,slots:recipeCardSlots(recipe.fields)}); if(!cardExists) created.cards++
 const viewUid=`view-${recipe.entityUid}`, viewExists=await deps.views.findByUid(site.id,viewUid)
 await deps.views.upsert(site.id,{uid:viewUid,name:recipe.title,entityUid:recipe.entityUid,cardTemplateUid:recipe.card,displayMode:'carousel',filterLogic:'AND',viewMode:'card',paginationConfig:{mode:'limit',limit:6}}); if(!viewExists) created.views++
 const api:any=deps.documents.documents(site.id,recipe.entityUid)
 for(const sample of recipe.samples){const doc=await api.findOne(String(sample.slug),{status:'all'}).catch(()=>null);if(!doc){const createdDoc=await api.create({data:sample,slug:String(sample.slug),status:'published',locale:site.defaultLocale},actor);await api.publish(createdDoc.id,{},actor);created.documents++}}
 const field=recipe.entityUid==='article'?'title':'name', summary=recipe.entityUid==='article'?'excerpt':recipe.entityUid==='place'?'city':'description'
 const tree:any[]=[{type:'HorizontalCarousel',slots:{items:[{type:'VisualQueryList',props:{entityUid:recipe.entityUid,limit:6,viewMode:'Carte'},slots:{itemTemplate:[{type:'ContentCard',props:{title:{source:'loop_item',path:field},summary:{source:'loop_item',path:summary},href:{source:'loop_item',path:'url'}}}]}}]}}]
 if (!site.navigation?.length) await deps.sites.update(site.id,{navigation:[{label:'Accueil',path:'/'}]})
 const pages=await deps.pages.listBySite(site.id), existingHome=pages.find(p=>p.path==='/'), existingDetail=pages.find(p=>p.path===recipe.path)
 const home=await deps.pages.upsert(site.id,existingHome?.id??null,{slug:'home',path:'/',title:recipe.title,status:'published',locale:site.defaultLocale,tree}); if(!existingHome)created.pages++
 await deps.pages.upsert(site.id,existingDetail?.id??null,{slug:recipe.entityUid,title:recipe.title,path:recipe.path,pageKind:'entity_detail',boundEntityUid:recipe.entityUid,status:'published',locale:site.defaultLocale,tree:[]}); if(!existingDetail)created.pages++
 const regions=await deps.canvas.listRegions(site.id); if(!regions.some(r=>r.region==='header'||r.slug==='header')){await deps.canvas.saveRegion(site.id,null,{slug:'header',name:'Header',region:'header',enabled:true,tree:[{id:'hdr-badge',type:'ui.badge_chip',props:{text:recipe.title}}]});created.regions++}
 await deps.tagCache.invalidateTags([`site:${site.id}`]); await deps.audit?.log({siteId:site.id,actorType:'system',actorId:'recipe',action:'recipe.apply',resourceType:'recipe',resourceId:recipeId,diffSummary:created} as any)
 return {applied:true,recipeId,created,homePageId:home.id}
}
