import{cmsGet,cmsSend}from'./client-base';const e=encodeURIComponent,p=(x:string)=>`/api/v1/${x}`;
export type SeoAudit={id:string;path:string;score:number;issues:string[];createdAt?:string};
export const listAdminSeoAudits=(s:string)=>cmsGet<{items:SeoAudit[]}>(p(`admin/sites/${e(s)}/seo-audits`));
export const runAdminSeoAudit=(s:string,b?:unknown)=>cmsSend<SeoAudit>('POST',p(`admin/sites/${e(s)}/seo-audits`),b);
export const getAdminAccessibilityAudit=(s:string)=>cmsGet<{score:number;issues:string[]}>(p(`admin/sites/${e(s)}/accessibility-audit`));
