import type { Hono } from 'hono'
import type { CmsContext } from '../cms-context.js'

/** Événement CMS générique émis sur le bus (forme stable pour les plugins). */
export interface CmsPluginEvent {
  type: string
  siteId: string | null
  documentId?: string
  entityUid?: string
  payload?: Record<string, unknown>
}

/** Outil MCP enregistrable par un plugin. */
export interface McpToolDef {
  name: string
  description: string
  inputSchema: Record<string, unknown>
  handler: (args: Record<string, unknown>, ctx: PluginContext) => Promise<unknown>
}

export interface PluginContext {
  cms?: CmsContext
}

/** Contrat minimal d'une extension : le noyau CMS reste générique, sans module métier en dur. */
export interface CmsPlugin {
  name: string
  version: string
  registerRoutes: (app: Hono, ctx: PluginContext) => void
  registerMcpTools?: (addTool: (tool: McpToolDef) => void, ctx: PluginContext) => void
  onDocumentEvent?: (event: CmsPluginEvent) => void
}
