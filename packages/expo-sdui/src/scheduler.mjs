export const buildScheduledPostPayload=(title,channel,scheduledFor,payload={})=>({title:String(title||'').trim(),channel:['web','newsletter','social'].includes(channel)?channel:'web',scheduledFor:String(scheduledFor),payload:payload&&typeof payload==='object'?payload:{}})
export const normalizeScheduledStatus=(s)=>['queued','published','cancelled'].includes(s)?s:'queued'
