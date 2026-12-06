import { Hono } from 'hono'
import type { CmsContext } from '../cms/cms-context.js'
import type { SiteStore } from '../cms/admin/site-store.js'
import type { Authorizer } from '../cms/auth/authorizer.js'
import { allowAllAuthorizer } from '../cms/auth/authorizer.js'
import { listRecipes } from '../cms/canvas/recipe-catalog.js'
import { applyRecipe } from '../cms/canvas/recipes.js'
import type { TaxonomyStore } from '../cms/canvas/taxonomy-store.js'
export function createAdminRecipesRouter(d: { cms: CmsContext; sites: SiteStore; taxonomies: TaxonomyStore; authorizer?: Authorizer }) {
 const r=new Hono(), auth=d.authorizer??allowAllAuthorizer
 r.get('/api/v1/admin/recipes',async c=>{await auth.authorize(c,'schema:read');return c.json({items:listRecipes()})})
 r.post('/api/v1/admin/sites/:siteSlug/recipes/:recipeId/apply',async c=>{await auth.authorize(c,'schema:write');return c.json(await applyRecipe({...d.cms,taxonomies:d.taxonomies},c.req.param('siteSlug'),c.req.param('recipeId')))})
 return r
}
