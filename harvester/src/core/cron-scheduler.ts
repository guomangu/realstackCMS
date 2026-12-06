export type ScheduledJob = { intervalMs?: number; cronExpr?: string; task: () => void | Promise<void> }
type Entry = ScheduledJob & { running: boolean; timer?: ReturnType<typeof setInterval>; errors: unknown[] }
export function createCronScheduler() {
  const jobs = new Map<string, Entry>()
  const register = (name: string, job: ScheduledJob) => {
    if (!job.intervalMs && !job.cronExpr) throw new Error('intervalMs or cronExpr required')
    jobs.set(name, { ...job, running: false, errors: [] })
  }
  const runNow = async (name: string) => {
    const job = jobs.get(name)
    if (!job || job.running) return false
    job.running = true
    try { await job.task() } catch (error) { job.errors.push(error) } finally { job.running = false }
    return true
  }
  const start = () => jobs.forEach((job, name) => {
    const interval = job.intervalMs ?? cronInterval(job.cronExpr!)
    job.timer = setInterval(() => { void runNow(name) }, interval)
  })
  const stop = () => jobs.forEach((job) => { if (job.timer) clearInterval(job.timer); job.timer = undefined })
  const list = () => [...jobs].map(([name, job]) => ({ name, running: job.running, errors: [...job.errors] }))
  return { register, start, stop, list, runNow }
}
function cronInterval(expr: string): number {
  const minute = expr.trim().split(/\s+/)[0]
  const every = minute?.match(/^\*\/(\d+)$/)
  return Math.max(1000, (every ? Number(every[1]) : 1) * 60_000)
}
