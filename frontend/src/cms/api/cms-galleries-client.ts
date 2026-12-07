import{cmsGet,cmsSend}from'./client-base';const e=encodeURIComponent,p=(x:string)=>`/api/v1/${x}`;
export type Gallery={id:string;title:string;description?:string;images?:string[]};
export const listPublicGalleries=(s:string)=>cmsGet<{items:Gallery[]}>(p(`render/${e(s)}/galleries`));
export const listAdminGalleries=(s:string)=>cmsGet<{items:Gallery[]}>(p(`admin/sites/${e(s)}/galleries`));
export const upsertAdminGallery=(s:string,b:unknown)=>cmsSend<Gallery>('POST',p(`admin/sites/${e(s)}/galleries`),b);
export const deleteAdminGallery=(s:string,id:string)=>cmsSend<unknown>('DELETE',p(`admin/sites/${e(s)}/galleries/${e(id)}`));
