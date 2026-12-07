import type { Hono } from 'hono'
import type { RenderRouterDeps } from './cms-render.js'
import { registerCmsShareRoutes } from './cms-share.js'
import { createCmsNavigationRouter } from './cms-navigation.js'
import { createCmsRenderSearchRouter } from './cms-render-search.js'
import { createWikiTocRouter } from './cms-wiki-toc.js'
import { createWikiHistoryRouter } from './cms-wiki-history.js'
import { createWikiBacklinksRouter } from './cms-wiki-backlinks.js'
import { createCmsAuthorsRouter } from './cms-authors.js'
import { createCmsManifestRouter } from './cms-manifest.js'
import { createCmsCommunityStatsRouter } from './cms-community-stats.js'
import { createCmsTrendingRouter } from './cms-trending.js'
import { createCmsContributorsRouter } from './cms-contributors.js'
import { createCmsTagsRouter } from './cms-tags.js'
import { createCmsNeighborsRouter } from './cms-neighbors.js'
import { createCmsActivityRouter } from './cms-activity.js'
import { createCmsCommentsThreadRouter } from './cms-comments-thread.js'
import { createCmsSummaryRouter } from './cms-summary.js'
import { createCmsMarkdownRouter } from './cms-markdown.js'
import { createCmsDocStatsRouter } from './cms-doc-stats.js'
import { createCmsPublicTypesRouter } from './cms-public-types.js'
export function mountCommunityRenderRouters(router: Hono, deps: RenderRouterDeps): void {
  registerCmsShareRoutes(router, deps)
  router.route('/', createCmsNavigationRouter(deps)); router.route('/', createCmsRenderSearchRouter(deps))
  for (const factory of [createWikiTocRouter, createWikiHistoryRouter, createWikiBacklinksRouter, createCmsAuthorsRouter, createCmsManifestRouter, createCmsCommunityStatsRouter, createCmsTrendingRouter, createCmsContributorsRouter, createCmsTagsRouter, createCmsNeighborsRouter, createCmsActivityRouter, createCmsCommentsThreadRouter, createCmsSummaryRouter, createCmsMarkdownRouter, createCmsDocStatsRouter, createCmsPublicTypesRouter]) router.route('/', factory(deps))
}
