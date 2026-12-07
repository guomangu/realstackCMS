import{cmsGet,cmsSend}from'./client-base';const e=encodeURIComponent,p=(x:string)=>`/api/v1/${x}`;
export type Shortlink={id:string;code:string;targetUrl:string;clicks?:number};
export const resolvePublicShortlink=(s:string,code:string)=>cmsGet<Shortlink>(p(`render/${e(s)}/shortlinks/${e(code)}`));
export const listAdminShortlinks=(s:string)=>cmsGet<{items:Shortlink[]}>(p(`admin/sites/${e(s)}/shortlinks`));
export const createAdminShortlink=(s:string,b:unknown)=>cmsSend<Shortlink>('POST',p(`admin/sites/${e(s)}/shortlinks`),b);
export const deleteAdminShortlink=(s:string,id:string)=>cmsSend<unknown>('DELETE',p(`admin/sites/${e(s)}/shortlinks/${e(id)}`));
