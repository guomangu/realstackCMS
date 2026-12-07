import{cmsGet,cmsSend}from'./client-base';const e=encodeURIComponent,p=(x:string)=>`/api/v1/${x}`;
export type GeoLocation={id:string;name:string;address:string;latitude:number;longitude:number};
export const listPublicGeoLocations=(s:string)=>cmsGet<{items:GeoLocation[]}>(p(`render/${e(s)}/geo-locations`));
export const listAdminGeoLocations=(s:string)=>cmsGet<{items:GeoLocation[]}>(p(`admin/sites/${e(s)}/geo-locations`));
export const upsertAdminGeoLocation=(s:string,b:unknown)=>cmsSend<GeoLocation>('POST',p(`admin/sites/${e(s)}/geo-locations`),b);
export const deleteAdminGeoLocation=(s:string,id:string)=>cmsSend<unknown>('DELETE',p(`admin/sites/${e(s)}/geo-locations/${e(id)}`));
