export const normalizeEsignPortalNode=(n={})=>({...n,type:'ui.esign_portal',props:{...(n.props||{})}})
export const buildEsignSignaturePayload=(token,signature)=>({signerToken:String(token),signature:String(signature||'')})
