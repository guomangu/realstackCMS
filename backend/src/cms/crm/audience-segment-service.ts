export interface AudienceContact { id: string; email: string; status: string; tags: string[]; tier?: string | null; unsubscribeToken: string }
export interface AudienceSegment { status?: string; tags?: string[]; tier?: string }
export interface DispatchResult { campaignId: string; sent: number; failed: number }
export interface CampaignDispatchStore { claim(siteId: string, key: string, campaignId: string): Promise<boolean>; complete(siteId: string, key: string, result: DispatchResult): Promise<void> }
export class InMemoryCampaignDispatchStore implements CampaignDispatchStore {
  private claimed = new Set<string>()
  private results = new Map<string, DispatchResult>()
  async claim(siteId: string, key: string) { const scoped = `${siteId}:${key}`; if (this.claimed.has(scoped)) return false; this.claimed.add(scoped); return true }
  async complete(siteId: string, key: string, result: DispatchResult) { this.results.set(`${siteId}:${key}`, result) }
}
export function selectAudience(contacts: AudienceContact[], segment: AudienceSegment = {}) {
  return contacts.filter((contact) => contact.status === 'subscribed' && (!segment.status || contact.status === segment.status) &&
    (!segment.tags?.length || segment.tags.every((tag) => contact.tags.includes(tag))) && (!segment.tier || contact.tier === segment.tier))
}
export function createAudienceSegmentService(deps: { dispatches: CampaignDispatchStore; contacts(siteId: string): Promise<AudienceContact[]>; send(contact: AudienceContact, campaignId: string): Promise<void> }) {
  return {
    async select(siteId: string, segment?: AudienceSegment) { return selectAudience(await deps.contacts(siteId), segment) },
    async dispatch(input: { siteId: string; campaignId: string; idempotencyKey: string; segment?: AudienceSegment }) {
      const key = `${input.campaignId}:${input.idempotencyKey}`
      if (!input.idempotencyKey || !await deps.dispatches.claim(input.siteId, key, input.campaignId)) return { campaignId: input.campaignId, sent: 0, failed: 0, duplicate: true }
      const recipients = await this.select(input.siteId, input.segment), result: DispatchResult = { campaignId: input.campaignId, sent: 0, failed: 0 }
      for (const contact of recipients) { try { await deps.send(contact, input.campaignId); result.sent++ } catch { result.failed++ } }
      await deps.dispatches.complete(input.siteId, key, result)
      return { ...result, duplicate: false }
    },
  }
}
