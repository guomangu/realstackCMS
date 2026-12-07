import { craftContentHandlers } from './craft-content-handlers.js'
import { craftLayoutHandlers } from './craft-layout-handlers.js'
import { craftMediaHandlers } from './craft-media-handlers.js'

export function craftHandlers(deps: any) {
  return {
    ...craftContentHandlers(deps),
    ...craftLayoutHandlers(deps),
    ...craftMediaHandlers(deps),
  }
}
