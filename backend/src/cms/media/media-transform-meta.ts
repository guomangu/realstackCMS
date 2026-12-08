import type { TransformParams, TransformResult } from './media-transformer.js'

export interface MediaTransformMeta {
  width: number
  height: number
  mimeType: string
  format: TransformParams['format']
  quality: number
  fit: TransformParams['fit']
  blur: number
  cacheKey: string
}

/** Stable variant identity for cache headers, storage keys, and media UI metadata. */
export function mediaTransformMeta(params: TransformParams, result: TransformResult): MediaTransformMeta {
  const { w = 0, h = 0, fit, format, q, blur } = params
  const cacheKey = [format, w, h, fit, q, blur].join('-')
  return { width: result.width, height: result.height, mimeType: result.mimeType, format, quality: q, fit, blur, cacheKey }
}

export function mediaTransformCacheKey(sourceId: string, meta: MediaTransformMeta): string {
  return `${encodeURIComponent(sourceId)}:${meta.cacheKey}`
}
