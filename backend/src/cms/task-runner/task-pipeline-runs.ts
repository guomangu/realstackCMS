export interface PipelineStep { id: string; run(input: Record<string, unknown>, context: { runId: string; attempt: number }): Promise<Record<string, unknown> | void> }
export interface PipelineStore { triggerRun(definitionId: string, input: unknown): Promise<any>; retryRun(id: string): Promise<any> }
export async function executeTaskPipeline(store: PipelineStore, definitionId: string, input: Record<string, unknown>, steps: PipelineStep[], retryId?: string) {
  const run = retryId ? await store.retryRun(retryId) : await store.triggerRun(definitionId, input)
  if (!run) throw new Error('Task run not found')
  run.attempt = Math.max(1, run.attempt ?? run.attempts ?? 0)
  run.stepLogs ??= []
  run.status = 'running'
  let state = { ...input }
  for (const step of steps) {
    const startedAt = new Date().toISOString()
    try {
      state = { ...state, ...(await step.run(state, { runId: run.id, attempt: run.attempt }) ?? {}) }
      run.stepLogs.push({ stepId: step.id, attempt: run.attempt, status: 'succeeded', startedAt, finishedAt: new Date().toISOString() })
    } catch (error) {
      run.stepLogs.push({ stepId: step.id, attempt: run.attempt, status: 'failed', startedAt, finishedAt: new Date().toISOString(), error: String(error) })
      run.status = 'failed'; run.error = String(error); run.finishedAt = new Date().toISOString(); throw error
    }
  }
  run.status = 'succeeded'; run.output = state; run.finishedAt = new Date().toISOString()
  return run
}
