export const buildAutomationTriggerPayload = (event,payload={}) => ({event:String(event),payload:payload&&typeof payload==='object'?payload:{}})
export const normalizeAutomationLog = (log={}) => ({...log,status:['executed','skipped','failed'].includes(log.status)?log.status:'skipped'})
