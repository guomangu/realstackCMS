import{cmsGet,cmsSend}from'./client-base';const e=encodeURIComponent,p=(x:string)=>`/api/v1/${x}`;
export type License={id:string;name:string;maxActivations:number;activations:number;revoked:boolean};
export type LicenseIssue={license:License;key:string};
export const verifyPublicLicense=(s:string,key:string)=>cmsSend<{valid:boolean;license:License|null}>('POST',p(`render/${e(s)}/licenses/verify`),{key});
export const listAdminLicenses=(s:string)=>cmsGet<{items:License[]}>(p(`admin/sites/${e(s)}/licenses`));
export const createAdminLicense=(s:string,b:unknown)=>cmsSend<LicenseIssue>('POST',p(`admin/sites/${e(s)}/licenses`),b);
export const revokeAdminLicense=(s:string,id:string)=>cmsSend<unknown>('DELETE',p(`admin/sites/${e(s)}/licenses/${e(id)}`));
