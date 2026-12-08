import type { NotificationInput, NotificationStore } from './notification-store.js'
export type NotificationChannel = 'in-app' | 'email' | 'webhook'
export interface NotificationTemplate { subject: string; body: string }
export interface WorkflowPreference { channels: NotificationChannel[]; digestMinutes?: number; quiet?: boolean }
export interface NotificationWorkflowDeps {
  store: NotificationStore; preference(siteId: string, userId: string): Promise<WorkflowPreference>
  email?(userId: string, message: NotificationTemplate): Promise<void>
  webhook?(userId: string, message: NotificationTemplate): Promise<void>
  digest?(userId: string, items: NotificationInput[]): Promise<void>
}
const render = (value: string, data: Record<string, unknown>) => value.replace(/\{([a-zA-Z0-9_]+)\}/g, (_m, key: string) => String(data[key] ?? ''))
export function createNotificationWorkflowService(deps: NotificationWorkflowDeps) {
  return {
    async notify(input: NotificationInput, template: NotificationTemplate, data: Record<string, unknown> = {}) {
      const prefs = await deps.preference(input.siteId, input.recipientHandle), message = { subject: render(template.subject, data), body: render(template.body, data) }
      if (prefs.quiet) return { delivered: [] as NotificationChannel[] }
      const delivered: NotificationChannel[] = []
      if (prefs.channels.includes('in-app')) { await deps.store.createMany([{ ...input, excerpt: message.body.slice(0, 280) }]); delivered.push('in-app') }
      if (prefs.channels.includes('email') && deps.email) { await deps.email(input.recipientHandle, message); delivered.push('email') }
      if (prefs.channels.includes('webhook') && deps.webhook) { await deps.webhook(input.recipientHandle, message); delivered.push('webhook') }
      return { delivered }
    },
    async digest(userId: string, siteId: string, items: NotificationInput[]) {
      const prefs = await deps.preference(siteId, userId)
      if (prefs.digestMinutes && prefs.digestMinutes > 0 && items.length) await deps.digest?.(userId, items)
      return items.length
    },
  }
}
