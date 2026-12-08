import{cmsGet,cmsSend}from'./client-base';const e=encodeURIComponent,p=(x:string)=>`/api/v1/${x}`;
export type SmartTable={id:string;name:string;columns:string[];rows:Record<string,unknown>[]};
export const listPublicTables=(s:string)=>cmsGet<{items:SmartTable[]}>(p(`render/${e(s)}/tables`));
export const getPublicTable=(s:string,id:string)=>cmsGet<SmartTable>(p(`render/${e(s)}/tables/${e(id)}`));
export const listAdminTables=(s:string)=>cmsGet<{items:SmartTable[]}>(p(`admin/sites/${e(s)}/tables`));
export const queryAdminTableRows=(s:string,id:string,q:{sort?:{field:string;direction:'asc'|'desc'}[];limit?:number;offset?:number})=>cmsSend<{rows:{key:string;data:Record<string,unknown>}[];total:number}>('POST',p(`admin/sites/${e(s)}/smart-tables/${e(id)}/query`),q);
export const upsertAdminTable=(s:string,b:unknown)=>cmsSend<SmartTable>('POST',p(`admin/sites/${e(s)}/tables`),b);
export const deleteAdminTable=(s:string,id:string)=>cmsSend<unknown>('DELETE',p(`admin/sites/${e(s)}/tables/${e(id)}`));
