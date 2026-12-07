import { cmsGet,cmsSend } from './client-base';
const e=encodeURIComponent,p=(s:string)=>`/api/v1/${s}`;
export type FeatureFlag={id:string;key:string;enabled:boolean;description?:string};
export const listPublicFeatureFlags=(slug:string)=>cmsGet<{items:FeatureFlag[]}>(p(`render/${e(slug)}/feature-flags`));
export const listAdminFeatureFlags=(slug:string)=>cmsGet<{items:FeatureFlag[]}>(p(`admin/sites/${e(slug)}/feature-flags`));
export const upsertAdminFeatureFlag=(slug:string,body:unknown)=>cmsSend<FeatureFlag>('POST',p(`admin/sites/${e(slug)}/feature-flags`),body);
export const updateAdminFeatureFlag=(slug:string,id:string,body:unknown)=>cmsSend<unknown>('PATCH',p(`admin/sites/${e(slug)}/feature-flags/${e(id)}`),body);
export const getAdminGdprRequests=(slug:string)=>cmsGet<{items:{id:string;email:string;status:string}[]}>(p(`admin/sites/${e(slug)}/gdpr/requests`));
export const submitGdprRequest=(slug:string,body:unknown)=>cmsSend<unknown>('POST',p(`render/${e(slug)}/gdpr/requests`),body);
