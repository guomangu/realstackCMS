export type EdgeHookEvent = 'entry.published' | 'order.created' | 'form.submitted'
export interface EdgeHookContext { siteId: string; event: EdgeHookEvent; payload: Record<string, unknown> }
export interface EdgeHook { id: string; event: EdgeHookEvent; run(context: EdgeHookContext, signal: AbortSignal): Promise<void> | void }
export interface EdgeHookDeps { audit(entry: { siteId: string; hookId: string; event: EdgeHookEvent; outcome: 'success' | 'failed' | 'timeout'; error?: string }): Promise<void> }
export function createEdgeHooksService(deps: EdgeHookDeps, options: { concurrency?: number; timeoutMs?: number } = {}) {
  const hooks = new Map<string, EdgeHook>(), concurrency = Math.max(1, Math.min(16, options.concurrency ?? 4))
  let active = 0
  const timeoutMs = Math.max(50, Math.min(30000, options.timeoutMs ?? 5000))
  return {
    register(hook: EdgeHook) { if (!hook.id || hooks.has(hook.id)) throw new Error('Hook id must be unique'); hooks.set(hook.id, hook); return () => hooks.delete(hook.id) },
    async dispatch(context: EdgeHookContext) {
      const pending = [...hooks.values()].filter((hook) => hook.event === context.event)
      let cursor = 0
      const worker = async () => {
        while (cursor < pending.length && active < concurrency) {
          const hook = pending[cursor++]!, controller = new AbortController()
          active++
          let timer: ReturnType<typeof setTimeout> | undefined
          const outcome = await Promise.race([
            Promise.resolve().then(() => hook.run(context, controller.signal)).then(() => 'success' as const, () => 'failed' as const).finally(() => { active-- }),
            new Promise<'timeout'>((resolve) => { timer = setTimeout(() => { controller.abort(); resolve('timeout') }, timeoutMs) }),
          ])
          if (timer) clearTimeout(timer)
          await deps.audit({ siteId: context.siteId, hookId: hook.id, event: context.event, outcome })
        }
      }
      await Promise.all(Array.from({ length: Math.min(concurrency, pending.length) }, worker))
    },
  }
}
