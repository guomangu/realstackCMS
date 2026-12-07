import { extractSocialTokens } from './social-tokens.js'
export function extractHashtags(input: unknown): string[] {
  return extractSocialTokens(input, /(?:^|[\s(])#([a-zA-Z0-9_-]{2,32})/g)
}
export function mergeHashtags(data: Record<string, unknown>): string[] {
  const explicit = Array.isArray(data.hashtags) ? data.hashtags.filter((tag): tag is string => typeof tag === 'string').map((tag) => tag.trim().replace(/^#/, '').toLowerCase()).filter(Boolean) : []
  return [...new Set([...explicit, ...extractHashtags(data)])].slice(0, 20)
}
export function attachExtractedHashtags(data: Record<string, unknown>): Record<string, unknown> {
  if (Array.isArray(data.hashtags)) return data
  const hashtags = extractHashtags(data)
  return hashtags.length ? { ...data, hashtags } : data
}
