export const normalizeAlertEvent=(e={})=>({...e,acknowledged:e.acknowledged===true})
export const normalizeAlertMetric=(m)=>['error_rate','quota_80pct','webhook_fail'].includes(m)?m:'error_rate'
