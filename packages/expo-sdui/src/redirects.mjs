export const normalizeRedirect=(r={})=>({...r,statusCode:[301,302,307,308].includes(r.statusCode)?r.statusCode:301})
export const buildRedirectTarget=(url)=>{const u=new URL(String(url),'https://local.invalid');if(!['http:','https:'].includes(u.protocol))throw Error('Unsafe redirect URL');return String(url)}
