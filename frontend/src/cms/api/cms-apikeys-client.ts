import{cmsGet,cmsSend}from'./client-base';const e=encodeURIComponent,p=(x:string)=>`/api/v1/${x}`;
export type ApiKey={id:string;name:string;prefix?:string;createdAt?:string};
export const listAdminApiKeys=(s:string)=>cmsGet<{items:ApiKey[]}>(p(`admin/sites/${e(s)}/api-keys`));
export const createAdminApiKey=(s:string,b:unknown)=>cmsSend<{key:ApiKey;secret:string}>('POST',p(`admin/sites/${e(s)}/api-keys`),b);
export const revokeAdminApiKey=(s:string,id:string)=>cmsSend<unknown>('DELETE',p(`admin/sites/${e(s)}/api-keys/${e(id)}`));
export const getAdminApiUsage=(s:string)=>cmsGet<{usage:Record<string,number>}>(p(`admin/sites/${e(s)}/usage`));
export const getAdminApiKeyUsage=(s:string,id:string)=>cmsGet<{id:string;usage:Record<string,number>;quota:number|null}>(p(`admin/sites/${e(s)}/api-keys/${e(id)}/usage`));
export const setAdminApiKeyQuota=(s:string,id:string,quota:number|null)=>cmsSend<unknown>('PATCH',p(`admin/sites/${e(s)}/api-keys/${e(id)}/quota`),{quota});
