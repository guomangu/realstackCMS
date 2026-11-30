import type { Hono } from 'hono'
import type { CmsPlugin, PluginContext } from './plugin.types.js'
import type { EventBus } from '../events/event-bus.js'

/** Parse `ENABLED_PLUGINS` ("legacy-harvester,autre") en noms propres. */
export function parseEnabledPlugins(raw: string | undefined): string[] {
  return (raw ?? '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
}

/**
 * Charge les plugins activés via import dynamique :
 * aucun module legacy n'est chargé tant que ENABLED_PLUGINS ne le demande pas.
 */
export async function loadEnabledPlugins(raw: string | undefined, ctx: PluginContext): Promise<CmsPlugin[]> {
  const plugins: CmsPlugin[] = []
  for (const name of parseEnabledPlugins(raw)) {
    if (name === 'legacy-harvester') {
      const mod = await import('../../plugins/legacy-harvester/index.js')
      plugins.push(mod.legacyHarvesterPlugin(ctx))
    } else {
      throw new Error(`Plugin inconnu dans ENABLED_PLUGINS : "${name}"`)
    }
  }
  return plugins
}

/** Monte les routes de chaque plugin sur l'application Hono. */
export function registerPluginRoutes(app: Hono, plugins: CmsPlugin[], ctx: PluginContext): void {
  for (const plugin of plugins) plugin.registerRoutes(app, ctx)
}

/** Abonne chaque plugin au bus d'événements (hook onDocumentEvent, wildcard). */
export function subscribePluginEvents(bus: EventBus, plugins: CmsPlugin[]): void {
  for (const plugin of plugins) {
    if (plugin.onDocumentEvent) {
      const handler = plugin.onDocumentEvent.bind(plugin)
      bus.on('*', (event) => {
        Promise.resolve(handler(event)).catch((error) => console.error(`[plugin ${plugin.name}] onDocumentEvent :`, error))
      })
    }
  }
}
