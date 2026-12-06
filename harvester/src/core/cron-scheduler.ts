export type ScheduledJob = { intervalMs?: number; cronExpr?: string; task: () => void | Promise<void> }
type Entry = ScheduledJob & { running: boolean; timer?: ReturnType<typeof setInterval>; errors: unknown[]; lastMinute?: number }
export function cronMatches(expr: string, date = new Date()): boolean {
  const fields = expr.trim().split(/\s+/)
  if (fields.length !== 5) throw new Error('cronExpr must contain five fields')
  const values = [date.getMinutes(), date.getHours(), date.getDate(), date.getMonth() + 1, date.getDay()]
  return fields.every((field, index) => matchesField(field, values[index]!, [0, 0, 1, 1, 0][index]!, [59, 23, 31, 12, 7][index]!))
}
function matchesField(field: string, value: number, min: number, max: number): boolean {
  return field.split(',').some((part) => {
    const [range, stepText] = part.split('/')
    const step = Number(stepText ?? 1)
    if (!Number.isInteger(step) || step < 1) return false
    const bounds = range === '*' ? [min, max] : range!.includes('-') ? range!.split('-').map(Number) : stepText ? [Number(range), max] : [Number(range), Number(range)]
    const [start, end] = bounds as [number, number]
    const actual = max === 7 && value === 0 && end === 7 ? 7 : value
    return actual >= start! && actual <= end! && (actual - start!) % step === 0
  })
}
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
    job.timer = setInterval(() => {
      if (!job.cronExpr) { void runNow(name); return }
      const now = new Date()
      const minute = Math.floor(now.getTime() / 60_000)
      if (minute !== job.lastMinute && cronMatches(job.cronExpr, now)) { job.lastMinute = minute; void runNow(name) }
    }, job.intervalMs ? Math.max(1000, job.intervalMs) : 1000)
  })
  const stop = () => jobs.forEach((job) => { if (job.timer) clearInterval(job.timer); job.timer = undefined })
  const list = () => [...jobs].map(([name, job]) => ({ name, running: job.running, errors: [...job.errors] }))
  return { register, start, stop, list, runNow }
}
