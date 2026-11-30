import type { ActorContext } from '../cms/auth/authorizer.js'
import type { DocumentQuery } from '../cms/documents/document.types.js'
import type { CardInput } from '../cms/cards/card-repo.js'
import { ApiError } from '../lib/errors.js'
import { createDocumentService } from '../cms/documents/document-service.js'
import { buildCapabilities } from '../cms/ai/capabilities-service.js'
import { applyBlueprint, type ApplierDeps } from '../cms/ai/blueprint-applier.js'
import { rollbackSnapshot, type SnapshotServiceDeps } from '../cms/ai/snapshot-service.js'
import { BlueprintRequestSchema } from '../cms/ai/blueprint.schema.js'
import type { McpDeps } from './cms-mcp-handler.js'

export const MCP_TOOL_NAMES = [
  'cms_capabilities',
  'cms_apply_blueprint',
  'cms_query_documents',
  'cms_mutate_document',
  'cms_upsert_card_template',
  'cms_rollback_snapshot',
] as const

const aiActor: ActorContext = { type: 'ai', id: 'mcp', scopes: ['*'] }

/** Ex\u00e9cute un outil MCP par nom (6 outils pr\u00eats pour tout client MCP). */
export async function callMcpTool(deps: McpDeps, name: string, args: Record<string, unknown>): Promise<unknown> {
  switch (name) {
    case 'cms_capabilities':
      return buildCapabilities(deps, args.siteSlug as string | undefined)
    case 'cms_apply_blueprint':
      return applyBlueprint(deps as ApplierDeps, BlueprintRequestSchema.parse(args), aiActor)
    case 'cms_query_documents': {
      const site = await deps.sites.findBySlug(String(args.siteSlug))
      if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
      const service = createDocumentService({ store: deps.docStore, registry: deps.registry, tagCache: deps.tagCache })
      return service.documents(site.id, String(args.entityUid)).findMany(args.query as DocumentQuery)
    }
    case 'cms_mutate_document': {
      const site = await deps.sites.findBySlug(String(args.siteSlug))
      if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
      const service = createDocumentService({ store: deps.docStore, registry: deps.registry, tagCache: deps.tagCache })
      const api = service.documents(site.id, String(args.entityUid))
      const op = String(args.op)
      if (op === 'create') return api.create(args.input as never, aiActor)
      if (op === 'update') return api.update(String(args.id), args.input as never, aiActor)
      if (op === 'delete') return api.delete(String(args.id), aiActor)
      if (op === 'publish') return api.publish(String(args.id), (args.opts ?? {}) as never, aiActor)
      throw new ApiError(400, 'INVALID_OP', `op inconnu: ${op}`)
    }
    case 'cms_upsert_card_template': {
      const site = await deps.sites.findBySlug(String(args.siteSlug))
      if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
      return deps.cards.upsert(site.id, args.input as CardInput)
    }
    case 'cms_rollback_snapshot':
      return rollbackSnapshot(deps as SnapshotServiceDeps, String(args.snapshotId), aiActor)
    default:
      throw new ApiError(400, 'UNKNOWN_TOOL', `Outil MCP inconnu : ${name}`)
  }
}
