import type { Hono } from 'hono'
import type { CmsPlugin, PluginContext } from '../../../../../../backend/src/cms/plugins/plugin.types.js'
import { enqueueHarvestJob } from '../../../../../../backend/src/lib/queue.js'
import { createHarvestRouter, type HarvestDeps } from './harvest.routes.js'
import { createLocationsRouter, type LocationsDeps } from './locations.routes.js'
import { findLocationWithFreshness, queryLocations } from './locations-repo.js'

export type { HarvestDeps, LocationsDeps }

/**
 * Plugin `legacy-harvester` : isole les routes métier historiques
 * (`/api/locations*`, `POST /api/harvest/:adapter`) hors du noyau CMS.
 * Activer via `ENABLED_PLUGINS=legacy-harvester`.
 */
export function legacyHarvesterPlugin(
  _ctx: PluginContext,
  deps: { locations?: LocationsDeps; harvest?: HarvestDeps } = {}
): CmsPlugin {
  return {
    name: 'legacy-harvester',
    version: '1.0.0',
    registerRoutes(app: Hono) {
      app.route('/', createLocationsRouter(deps.locations ?? { queryLocations, findLocationWithFreshness }))
      app.route('/', createHarvestRouter(deps.harvest ?? { enqueue: enqueueHarvestJob }))
    },
  }
}
