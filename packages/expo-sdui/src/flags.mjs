export const normalizeFlagResults=(flags={})=>Object.fromEntries(Object.entries(flags).map(([k,v])=>[k,v===true]))
export const buildGdprRequestPayload=(email,kind)=>({requesterEmail:String(email||'').trim().toLowerCase(),kind:kind==='erasure'?'erasure':'export'})
