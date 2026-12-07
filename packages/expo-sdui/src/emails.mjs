export const normalizeEmailPreviewNode=(n={})=>({...n,type:'ui.email_preview',props:{...(n.props||{})}})
export const buildEmailPreviewPayload=(slug,vars={})=>({slug:String(slug),vars:vars&&typeof vars==='object'?vars:{}})
