import { ApiError } from '../../lib/errors.js'
import { RECIPE_CATALOG } from './recipe-catalog.js'
import type { CmsContext } from '../cms-context.js'
import type { TaxonomyStore } from './taxonomy-store.js'
import type { FormStore } from '../plugins/builtin/forms/forms-store.js'
const actor = { type: 'system' as const, id: 'recipe', scopes: ['*'] }
export const recipeCardSlots = (fields: Record<string, unknown>[]) => {
 const field = (item: Record<string, unknown>, widget: 'title' | 'paragraph' | 'tag_status' | 'image') => ({ id: `recipe-${String(item.name)}`, kind: 'field' as const, path: String(item.name), widget })
 const header = fields.find((item) => item.fieldType === 'string' && typeof item.name === 'string')
 const body = fields.find((item) => item.fieldType === 'text' && typeof item.name === 'string') ?? fields.find((item) => item !== header && ['string', 'number'].includes(String(item.fieldType)) && typeof item.name === 'string')
 const media = fields.filter((item) => item.fieldType === 'media' && typeof item.name === 'string')
 const tags = fields.filter((item) => ['taxonomy', 'boolean', 'date'].includes(String(item.fieldType)) && typeof item.name === 'string')
 return { ...(header ? { header: [field(header, 'title')] } : {}), ...(media.length ? { media: media.map((item) => field(item, 'image')) } : {}), ...(body ? { body: [field(body, 'paragraph')] } : {}), ...(tags.length ? { tags: tags.map((item) => field(item, 'tag_status')) } : {}) }
}
export const recipeFormFields = (fields: Record<string, unknown>[], terms: string[]) => fields.filter((f) => ['string', 'text', 'number', 'date', 'taxonomy'].includes(String(f.fieldType))).map((f) => ({ name: String(f.name), label: String(f.label), type: f.fieldType === 'taxonomy' ? 'select' : f.fieldType === 'string' ? 'text' : f.fieldType === 'text' ? 'textarea' : String(f.fieldType), required: f.required === true, ...(f.fieldType === 'taxonomy' ? { options: terms } : {}) }))
export const recipeDetailTree = (entityUid: string, formUid: string, formTitle = 'Contribuer'): any[] => [
 { id: 'detail-title', type: 'ui.heading_text', props: { text: { source: 'route_entity', path: 'title' }, ...(entityUid === 'post' ? { presentation: 'social-post' } : {}) } },
 ...(entityUid === 'post' ? [{ id: 'detail-image', type: 'ui.media_banner', props: { image: { source: 'route_entity', path: 'imageUrl' }, title: { source: 'route_entity', path: 'title' }, alt: { source: 'route_entity', path: 'imageAlt' }, presentation: 'social-post' } }] : []),
 { id: 'detail-body', type: 'ui.callout_box', props: { variant: { source: 'static', value: 'info' }, text: { source: 'route_entity', path: 'body' }, ...(entityUid === 'post' ? { presentation: 'social-post' } : {}) } },
 { id: 'detail-reactions', type: 'ui.reaction_bar', props: { entityUid: { source: 'static', value: entityUid }, docId: { source: 'route_entity', path: 'id' }, likes: { source: 'route_entity', path: 'likes' }, ...(entityUid === 'post' ? { presentation: 'social-post' } : {}) } },
 ...(entityUid === 'post' ? [{ id: 'detail-comments', type: 'ui.comment_list', props: { entityUid: 'comment', postSlug: { source: 'route_entity', path: 'slug' }, title: 'Commentaires', presentation: 'social-post' } }] : []),
 ...(entityUid === 'wiki-page' ? [{ id: 'detail-wiki-toc', type: 'ui.wiki_toc', props: { title: 'Sommaire du Wiki' } }] : []),
 ...(entityUid === 'wiki-page' ? [{ id: 'wiki-history', type: 'ui.wiki_history', props: { entityUid: { source: 'static', value: 'wiki-page' }, slug: { source: 'route_entity', path: 'slug' }, title: { source: 'static', value: 'Historique du Wiki' } } }] : []),
 ...(entityUid === 'wiki-page' ? [{ id: 'wiki-backlinks', type: 'ui.wiki_backlinks', props: { slug: { source: 'route_entity', path: 'slug' }, title: { source: 'static', value: 'Liens entrants' } } }] : []),
 ...(entityUid === 'post' ? [] : [{ id: 'detail-form', type: 'ui.form_embed', props: { formUid: { source: 'static', value: formUid }, title: { source: 'static', value: formTitle } } }]),
]
export function recipeHomeTree(recipe: (typeof RECIPE_CATALOG)[number]): any[] {
 const field=recipe.titleField??(recipe.fields.some(item=>item.name==='name')?'name':'title')
 const summary=recipe.summaryField??String(recipe.fields.find(item=>item.fieldType==='text')?.name??'description')
 const embeds:any[]=recipe.form?[{id:'community-form',type:'ui.form_embed',props:{formUid:{source:'static',value:recipe.form.uid},title:{source:'static',value:recipe.form.name},...(recipe.id==='social-community'?{presentation:'social-composer'}:{})}}]:[]
 if(recipe.id==='wiki-knowledge') embeds.push({id:'wiki-toc-nav',type:'ui.wiki_toc',props:{title:{source:'static',value:'Sommaire du Wiki'}}})
 const card=()=>({type:'ContentCard',props:{title:{source:'loop_item',path:field},image:{source:'loop_item',path:'imageUrl'},summary:{source:'loop_item',path:summary},href:{source:'loop_item',path:'url'},...(recipe.id==='social-community'?{presentation:'social-post'}:{})}})
 const reactions=()=>recipe.entityUid==='post'?[{type:'ui.reaction_bar',props:{entityUid:{source:'loop_item',path:'entityUid'},docId:{source:'loop_item',path:'id'},likes:{source:'loop_item',path:'likes'},presentation:'social-post'}}]:[]
 const query={type:'VisualQueryList',props:{entityUid:recipe.entityUid,limit:6,viewMode:'Carte',...(recipe.id==='social-community'?{sort:'publishedAt:desc'}:{})},slots:{itemTemplate:[card(),...reactions()]}}
 const feed=recipe.id==='social-community'?{type:'ui.community_timeline',props:{entityUid:'post',presentation:'social-home'},slots:{items:[query],itemTemplate:[card(),...reactions()]}}:{type:'HorizontalCarousel',slots:{items:[query]}}
 return [...embeds,feed]
}
export async function applyRecipe(deps: CmsContext & { taxonomies: TaxonomyStore; forms?: FormStore }, siteSlug: string, recipeId: string) {
 const recipe=RECIPE_CATALOG.find(x=>x.id===recipeId); if(!recipe) throw new ApiError(404,'RECIPE_NOT_FOUND','Recipe not found')
 const site=await deps.sites.findBySlug(siteSlug); if(!site) throw new ApiError(404,'SITE_NOT_FOUND','Site not found')
 const siteVariables={...(site.siteVariables??{})}
 if(recipe.id==='social-community') siteVariables.recipeId='social-community'
 else if(siteVariables.recipeId==='social-community') delete siteVariables.recipeId
 if(siteVariables.recipeId!==site.siteVariables?.recipeId) await deps.sites.update(site.id,{siteVariables})
 const created={taxonomies:0,terms:0,entities:0,views:0,cards:0,pages:0,regions:0,documents:0,forms:0}
 let taxonomy=(await deps.taxonomies.list(site.id)).find(x=>x.uid===recipe.taxonomy)
 if(!taxonomy){taxonomy=await deps.taxonomies.create(site.id,{uid:recipe.taxonomy,name:recipe.taxonomy});created.taxonomies++}
 const terms=await deps.taxonomies.listTerms(site.id,taxonomy.id)
 for(const slug of recipe.terms) if(!terms.some(x=>x.slug===slug)){await deps.taxonomies.addTerm(site.id,taxonomy.id,{slug,name:slug,position:terms.length+created.terms});created.terms++}
 let entity=await deps.entities.findByUid(site.id,recipe.entityUid)
 if(!entity){entity=await deps.schemaService.createEntity(site.id,{uid:recipe.entityUid,displayName:recipe.title,singularName:recipe.title,pluralName:recipe.title,slugField:'slug',draftAndPublish:true,pathPattern:recipe.path},recipe.fields as any);created.entities++}
 const cardExists=await deps.cards.findByUid(site.id,recipe.card)
 await deps.cards.upsert(site.id,{uid:recipe.card,name:recipe.title,entityUid:recipe.entityUid,slots:recipeCardSlots((entity.fields?.length?entity.fields:recipe.fields) as unknown as Record<string,unknown>[])}); if(!cardExists) created.cards++
 const viewUid=`view-${recipe.entityUid}`, viewExists=await deps.views.findByUid(site.id,viewUid)
 await deps.views.upsert(site.id,{uid:viewUid,name:recipe.title,entityUid:recipe.entityUid,cardTemplateUid:recipe.card,displayMode:'carousel',filterLogic:'AND',viewMode:'card',paginationConfig:{mode:'limit',limit:6}}); if(!viewExists) created.views++
 const api:any=deps.documents.documents(site.id,recipe.entityUid)
 for(const sample of recipe.samples){const doc=await api.findOne(String(sample.slug),{status:'all'});if(!doc){const createdDoc=await api.create({data:sample,slug:String(sample.slug),status:'published',locale:site.defaultLocale},actor);await api.publish(createdDoc.id,{},actor);created.documents++}}
 if (recipe.form && deps.forms) { const prior=await deps.forms.findFormByUid(site.id,String(recipe.form.uid)); await deps.forms.upsertForm({ ...recipe.form, siteId:site.id, status:'published', fields:recipeFormFields(recipe.fields,recipe.terms) } as never); if(!prior)created.forms++ }
 if (recipe.secondary) {
  const sec=recipe.secondary, secEntity=await deps.entities.findByUid(site.id,sec.entityUid)
  if(!secEntity){await deps.schemaService.createEntity(site.id,{uid:sec.entityUid,displayName:sec.title,singularName:sec.title,pluralName:sec.title,slugField:'slug',draftAndPublish:true,pathPattern:sec.path},sec.fields as any);created.entities++}
  const secApi:any=deps.documents.documents(site.id,sec.entityUid)
  for(const sample of sec.samples){const doc=await secApi.findOne(String(sample.slug),{status:'all'});if(!doc){const createdDoc=await secApi.create({data:sample,slug:String(sample.slug),status:'published',locale:site.defaultLocale},actor);await secApi.publish(createdDoc.id,{},actor);created.documents++}}
  if(deps.forms){const prior=await deps.forms.findFormByUid(site.id,String(sec.form.uid));await deps.forms.upsertForm({...sec.form,siteId:site.id,fields:recipeFormFields(sec.fields,recipe.terms)} as never);if(!prior)created.forms++}
 }
 for (const support of recipe.supportingEntities ?? []) {
  if (!await deps.entities.findByUid(site.id, support.entityUid)) {
   await deps.schemaService.createEntity(site.id, { uid: support.entityUid, displayName: support.title, singularName: support.title, pluralName: support.title, slugField: null, draftAndPublish: true, pathPattern: support.path }, support.fields as any)
   created.entities++
  }
 }
 const tree:any[]=recipeHomeTree(recipe)
 if (!site.navigation?.length) await deps.sites.update(site.id,{navigation:[{label:'Accueil',path:'/'}]})
 const pages=await deps.pages.listBySite(site.id), existingHome=pages.find(p=>p.path==='/'), existingDetail=pages.find(p=>p.path===recipe.path)
 const home=await deps.pages.upsert(site.id,existingHome?.id??null,{slug:'home',path:'/',title:recipe.title,status:'published',locale:site.defaultLocale,tree}); if(!existingHome)created.pages++
 const interactiveUid = recipe.id === 'social-community' ? 'ajouter-commentaire' : 'proposer-edition'
 const formTitle = String(recipe.secondary?.form.name ?? recipe.form?.name ?? 'Contribuer')
 const detail = ['social-community', 'wiki-knowledge'].includes(recipe.id) ? recipeDetailTree(recipe.entityUid, interactiveUid, formTitle) : []
 await deps.pages.upsert(site.id,existingDetail?.id??null,{slug:recipe.entityUid,title:recipe.title,path:recipe.path,pageKind:'entity_detail',boundEntityUid:recipe.entityUid,status:'published',locale:site.defaultLocale,tree:detail}); if(!existingDetail)created.pages++
 const regions=await deps.canvas.listRegions(site.id); if(!regions.some(r=>r.region==='header'||r.slug==='header')){await deps.canvas.saveRegion(site.id,null,{slug:'header',name:'Header',region:'header',enabled:true,tree:[{id:'hdr-badge',type:'ui.badge_chip',props:{text:recipe.title}}]});created.regions++}
 await deps.tagCache.invalidateTags([`site:${site.id}`]); await deps.audit?.log({siteId:site.id,actorType:'system',actorId:'recipe',action:'recipe.apply',resourceType:'recipe',resourceId:recipeId,diffSummary:created} as any)
 return {applied:true,recipeId,created,homePageId:home.id}
}
