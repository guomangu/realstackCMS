import{cmsGet,cmsSend}from'./client-base';const e=encodeURIComponent,p=(x:string)=>`/api/v1/${x}`;
export type Classified={id:string;title:string;description?:string;priceCents?:number;status?:string};
export const listPublicClassifieds=(s:string)=>cmsGet<{items:Classified[]}>(p(`render/${e(s)}/classifieds`));
export const createPublicClassified=(s:string,b:unknown)=>cmsSend<Classified>('POST',p(`render/${e(s)}/classifieds`),b);
export const listAdminClassifieds=(s:string)=>cmsGet<{items:Classified[]}>(p(`admin/sites/${e(s)}/classifieds`));
export const updateAdminClassifiedStatus=(s:string,id:string,status:string)=>cmsSend<unknown>('PATCH',p(`admin/sites/${e(s)}/classifieds/${e(id)}`),{status});
