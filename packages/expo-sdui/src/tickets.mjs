export const buildTicketPayload=(email,subject,body)=>({email:String(email||'').trim().toLowerCase(),subject:String(subject||'').trim(),body:String(body||'').trim()})
export const normalizeTicketStatus=(s)=>['open','in_progress','resolved','closed'].includes(s)?s:'open'
