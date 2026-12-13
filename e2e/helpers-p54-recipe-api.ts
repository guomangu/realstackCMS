import { expect, type APIRequestContext } from '@playwright/test'
import { p52Request } from './helpers-p52-token-api'

const forumSeeds = { post: ['bienvenue', 'nouvelles-quartier', 'mieux-entraider'], comment: ['merci-camille', 'bonne-idee'] }

export async function assertP54RecipeHasNoForumSeeds(request: APIRequestContext, token: string, slug: string) {
  for (const [entity, sampleSlugs] of Object.entries(forumSeeds)) {
    const response = await p52Request(request, token, `/api/v1/cms/${slug}/${entity}?status=published`)
    expect(response.status(), `social-community ${entity} list after API recipe apply`).toBe(200)
    const page = await response.json() as { items: { slug?: string | null }[] }
    expect(page.items.filter(item => item.slug && sampleSlugs.includes(item.slug))).toHaveLength(0)
  }
}
