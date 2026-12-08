import { Hono } from 'hono'
import { z } from 'zod'
import type { FormStore } from '../cms/plugins/builtin/forms/forms-store.js'
import type { SiteStore } from '../cms/admin/site-store.js'
import { ApiError } from '../lib/errors.js'

export function createFormBranchingRouter(d:{store:FormStore;sites:SiteStore}):Hono{
 const r=new Hono()
 r.post('/api/v1/render/:siteSlug/forms/:id/evaluate-branching',async c=>{
  const site=await d.sites.findBySlug(c.req.param('siteSlug'));if(!site)throw new ApiError(404,'SITE_NOT_FOUND','Site introuvable.')
  const form=await d.store.findFormByUid(site.id,c.req.param('id'));if(!form)throw new ApiError(404,'FORM_NOT_FOUND','Formulaire introuvable.')
  const body=z.object({answers:z.record(z.string(),z.unknown()).optional(),formData:z.record(z.string(),z.unknown()).optional()}).parse(await c.req.json()),values=body.answers??body.formData??{}
  const steps=(form as typeof form&{steps?:unknown[]}).steps??[],visibleSteps=steps.filter((raw:any)=>{const when=raw.when;if(!Array.isArray(when)||when.length<3)return true;const [field,op,want]=when,got=values[String(field)];return op==='eq'?got===want:op==='neq'?got!==want:op==='in'?Array.isArray(want)&&want.includes(got):Boolean(got)})
  return c.json({formId:form.id,visibleSteps,hiddenSteps:steps.filter(x=>!visibleSteps.includes(x))})
 })
 return r
}
