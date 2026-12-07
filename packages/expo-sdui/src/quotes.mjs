export const normalizeQuoteRequestNode=(n={})=>({...n,type:'ui.quote_request',props:{...(n.props||{})}})
export const buildQuoteRequestPayload=(email,items)=>({customerEmail:String(email||'').trim().toLowerCase(),items:Array.isArray(items)?items:[]})
