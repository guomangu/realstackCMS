import { executeView } from './view-executor.js'
import type { ViewConfig, ViewExecuteParams } from './view.types.js'
import type { DocumentServiceApi } from '../documents/document-service.js'

export function executePublicView(view: ViewConfig, params: ViewExecuteParams, api: DocumentServiceApi) {
  return executeView({ ...view, queryConfig: { ...view.queryConfig, status: 'published', releaseId: undefined } }, params, api)
}
