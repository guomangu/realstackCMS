export const normalizeCertificateVerifyNode=(n={})=>({...n,type:'ui.certificate_verify',props:{...(n.props||{})}})
export const buildCertificateVerifyPayload=(code)=>({code:String(code||'').trim().toUpperCase()})
