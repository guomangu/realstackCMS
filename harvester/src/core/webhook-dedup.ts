export interface ReleaseWebhook { webhookId: string; eventType: string; releaseId: string; [key: string]: unknown }
export function deduplicateReleaseWebhooks<T extends ReleaseWebhook>(notifications: T[]): T[] {
  const seen = new Set<string>()
  return notifications.filter((event) => {
    const key = `${event.webhookId}\0${event.eventType}\0${event.releaseId}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}
