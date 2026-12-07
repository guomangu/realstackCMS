import{cmsGet,cmsSend}from'./client-base';const e=encodeURIComponent,p=(x:string)=>`/api/v1/${x}`;
export type Certificate={id:string;recipient:string;course:string;verificationCode:string;issuedAt?:string};
export const verifyPublicCertificate=(s:string,code:string)=>cmsGet<Certificate>(p(`render/${e(s)}/certificates/${e(code)}`));
export const listAdminCertificates=(s:string)=>cmsGet<{items:Certificate[]}>(p(`admin/sites/${e(s)}/certificates`));
export const issueAdminCertificate=(s:string,b:unknown)=>cmsSend<Certificate>('POST',p(`admin/sites/${e(s)}/certificates`),b);
