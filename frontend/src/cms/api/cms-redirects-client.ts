import{cmsGet,cmsSend}from'./client-base';const e=encodeURIComponent,p=(x:string)=>`/api/v1/${x}`;
export type Redirect={id:string;sourcePath:string;targetUrl:string;statusCode:number;active:boolean};
export const listAdminRedirects=(s:string)=>cmsGet<{items:Redirect[]}>(p(`admin/sites/${e(s)}/cms-redirects`));
export const createAdminRedirect=(s:string,b:unknown)=>cmsSend<Redirect>('POST',p(`admin/sites/${e(s)}/cms-redirects`),b);
export const deleteAdminRedirect=(s:string,id:string)=>cmsSend<unknown>('DELETE',p(`admin/sites/${e(s)}/cms-redirects/${e(id)}`));
