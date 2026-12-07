export const normalizeLicenseCheckerNode=(n={})=>({...n,type:'ui.license_checker',props:{...(n.props||{})}})
export const buildLicenseVerifyPayload=(key)=>({key:String(key||'').trim()})
