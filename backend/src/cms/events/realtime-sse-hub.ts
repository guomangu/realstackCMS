export interface SseEvent { type: string; siteId: string; entityUid?: string; data: unknown; id?: string }
export type SseSubscriber = (event: SseEvent) => void
interface Subscription { siteId: string; entityUid?: string; subscriber: SseSubscriber }
export function createRealtimeSseHub() {
  const subscriptions = new Set<Subscription>()
  return {
    subscribe(siteId: string, entityUid: string | undefined, subscriber: SseSubscriber) {
      if (!siteId) throw new Error('siteId is required')
      const subscription = { siteId, entityUid, subscriber }
      subscriptions.add(subscription)
      let active = true
      return () => { if (active) { active = false; subscriptions.delete(subscription) } }
    },
    publish(event: SseEvent) {
      let delivered = 0
      for (const subscription of subscriptions) {
        if (subscription.siteId !== event.siteId || (subscription.entityUid && subscription.entityUid !== event.entityUid)) continue
        try { subscription.subscriber(event); delivered++ } catch { subscriptions.delete(subscription) }
      }
      return delivered
    },
    subscriberCount(siteId?: string) { return [...subscriptions].filter((s) => !siteId || s.siteId === siteId).length },
  }
}
