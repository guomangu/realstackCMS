import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createApp } from '../src/app.js'
import { ApiError } from '../src/lib/errors.js'
import { allowAllAuthorizer, type Authorizer } from '../src/cms/auth/authorizer.js'
import type { CmsContext } from '../src/cms/cms-context.js'
import { createEventBus } from '../src/cms/events/event-bus.js'
import { parseEnabledPlugins, loadEnabledPlugins, collectStudioSlots, collectPluginMcpTools, collectPluginWorkers } from '../src/cms/plugins/plugin-registry.js'
import { formsPlugin } from '../src/cms/plugins/builtin/forms/index.js'
import { createMemoryFormStore } from '../src/cms/plugins/builtin/forms/forms-store.js'
import { submitForm, createIpRateLimiter, validateSubmission } from '../src/cms/plugins/builtin/forms/forms-service.js'
import { handleMcpRequest } from '../src/mcp/cms-mcp-handler.js'
import { createMemoryStores } from './helpers/memory-stores.js'
import { createMemoryAiStores } from './helpers/memory-ai-stores.js'

function fakeCtx() {
  const stores = createMemoryStores()
  const ai = createMemoryAiStores()
  const events = createEventBus()
  const cms = { sites: stores.sites, events, audit: ai.audit, authorizer: allowAllAuthorizer } as unknown as CmsContext
  return { stores, ai, events, cms }
}
export { assert, describe, it, createApp, ApiError, allowAllAuthorizer, Authorizer, CmsContext, createEventBus, parseEnabledPlugins, loadEnabledPlugins, collectStudioSlots, collectPluginMcpTools, collectPluginWorkers, formsPlugin, createMemoryFormStore, submitForm, createIpRateLimiter, validateSubmission, handleMcpRequest, createMemoryStores, createMemoryAiStores, fakeCtx }
