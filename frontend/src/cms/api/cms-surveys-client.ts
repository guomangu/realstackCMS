import{cmsGet,cmsSend}from'./client-base';const e=encodeURIComponent,p=(x:string)=>`/api/v1/${x}`;
export type Survey={id:string;question:string;responses?:number;averageScore?:number};
export const getPublicNpsSurvey=(s:string)=>cmsGet<Survey>(p(`render/${e(s)}/surveys/nps`));
export const submitPublicNpsResponse=(s:string,b:unknown)=>cmsSend<unknown>('POST',p(`render/${e(s)}/surveys/nps/responses`),b);
export const listAdminSurveys=(s:string)=>cmsGet<{items:Survey[]}>(p(`admin/sites/${e(s)}/surveys`));
export const createAdminSurvey=(s:string,b:unknown)=>cmsSend<Survey>('POST',p(`admin/sites/${e(s)}/surveys`),b);
