export const normalizeLivePollNode=(n={})=>({...n,type:'ui.live_poll',props:{...(n.props||{})}})
export const buildRsvpPayload=(name,email)=>({attendeeName:String(name||'').trim(),attendeeEmail:String(email||'').trim().toLowerCase()})
