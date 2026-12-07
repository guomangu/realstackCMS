import{cmsGet,cmsSend}from'./client-base';const e=encodeURIComponent,p=(x:string)=>`/api/v1/${x}`;
export type License={id:string;key:string;product:string;status:string};
export const verifyPublicLicense=(s:string,key:string)=>cmsGet<License>(p(`render/${e(s)}/licenses/${e(key)}`));
export const listAdminLicenses=(s:string)=>cmsGet<{items:License[]}>(p(`admin/sites/${e(s)}/licenses`));
export const createAdminLicense=(s:string,b:unknown)=>cmsSend<License>('POST',p(`admin/sites/${e(s)}/licenses`),b);
export const revokeAdminLicense=(s:string,id:string)=>cmsSend<unknown>('DELETE',p(`admin/sites/${e(s)}/licenses/${e(id)}`));
