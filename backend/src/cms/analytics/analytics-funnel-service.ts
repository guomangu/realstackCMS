import type { AnalyticsEventInput, AnalyticsRange, AnalyticsStore } from './analytics-store.js'
export interface FunnelStep { id: string; eventName?: string; path?: string }
const matches = (event: AnalyticsEventInput, step: FunnelStep) => Boolean(step.eventName ? event.eventName === step.eventName : step.path ? event.path === step.path && event.eventType === 'pageview' : false)
export async function computeConversionFunnel(store: AnalyticsStore, siteId: string, range: AnalyticsRange, steps: FunnelStep[]) {
  if (!steps.length || steps.length > 20 || steps.some((step) => !step.id || (!step.eventName && !step.path))) throw new Error('Invalid funnel steps')
  const events = (await store.exportEvents(siteId, range)).sort((a, b) => (a.createdAt?.getTime() ?? 0) - (b.createdAt?.getTime() ?? 0))
  const sessions = new Map<string, AnalyticsEventInput[]>()
  for (const event of events) { const list = sessions.get(event.sessionHash) ?? []; list.push(event); sessions.set(event.sessionHash, list) }
  const reached = steps.map(() => new Set<string>())
  for (const [session, history] of sessions) {
    let cursor = 0
    for (let index = 0; index < steps.length; index++) {
      const found = history.findIndex((event, position) => position >= cursor && matches(event, steps[index]!))
      if (found < 0) break
      reached[index]!.add(session); cursor = found + 1
    }
  }
  const funnel = steps.map((step, index) => ({ id: step.id, users: reached[index]!.size, conversionRate: index ? reached[index]!.size / Math.max(1, reached[index - 1]!.size) : 1 }))
  const attribution = new Map<string, { source: string; campaign: string; visits: Set<string>; conversions: Set<string> }>()
  for (const event of events) if (event.utmSource || event.utmCampaign) {
    const source = event.utmSource ?? 'unknown', campaign = event.utmCampaign ?? 'unknown', key = `${source}\0${campaign}`
    const group = attribution.get(key) ?? { source, campaign, visits: new Set<string>(), conversions: new Set<string>() }
    group.visits.add(event.sessionHash); if (reached.at(-1)?.has(event.sessionHash)) group.conversions.add(event.sessionHash); attribution.set(key, group)
  }
  const minCohort = 5, utm = [...attribution.values()].filter((row) => row.visits.size >= minCohort).map(({ source, campaign, visits, conversions }) => ({ source, campaign, visits: visits.size, conversions: conversions.size }))
  return { funnel, utm, privacyThreshold: minCohort }
}
