import{cmsGet,cmsSend}from'./client-base';const e=encodeURIComponent,p=(x:string)=>`/api/v1/${x}`;
export type BrandKit={name?:string;logoUrl?:string;colors?:string[];fontFamily?:string};
export const getPublicBrandKit=(s:string)=>cmsGet<BrandKit>(p(`render/${e(s)}/brand-kit`));
export const getAdminBrandKit=(s:string)=>cmsGet<BrandKit>(p(`admin/sites/${e(s)}/brand-kit`));
export const updateAdminBrandKit=(s:string,b:unknown)=>cmsSend<BrandKit>('PUT',p(`admin/sites/${e(s)}/brand-kit`),b);
