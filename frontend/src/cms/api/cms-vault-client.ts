import{cmsGet,cmsSend}from'./client-base';const e=encodeURIComponent,p=(x:string)=>`/api/v1/${x}`;
export type VaultItem={id:string;title:string;url?:string;username?:string;notes?:string};
export const listAdminVaultItems=(s:string)=>cmsGet<{items:VaultItem[]}>(p(`admin/sites/${e(s)}/vault`));
export const createAdminVaultItem=(s:string,b:unknown)=>cmsSend<VaultItem>('POST',p(`admin/sites/${e(s)}/vault`),b);
export const updateAdminVaultItem=(s:string,id:string,b:unknown)=>cmsSend<unknown>('PATCH',p(`admin/sites/${e(s)}/vault/${e(id)}`),b);
export const deleteAdminVaultItem=(s:string,id:string)=>cmsSend<unknown>('DELETE',p(`admin/sites/${e(s)}/vault/${e(id)}`));
