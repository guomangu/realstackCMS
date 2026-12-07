import { cmsGet,cmsSend } from './client-base';
const e=encodeURIComponent,p=(s:string)=>`/api/v1/${s}`;
export type Plan={id:string;name:string;priceCents:number;interval:string};
export const listPublicPlans=(slug:string)=>cmsGet<{items:Plan[]}>(p(`render/${e(slug)}/subscriptions/plans`));
export const createPublicSubscription=(slug:string,body:unknown)=>cmsSend<unknown>('POST',p(`render/${e(slug)}/subscriptions`),body);
export const cancelPublicSubscription=(slug:string,id:string)=>cmsSend<unknown>('POST',p(`render/${e(slug)}/subscriptions/${e(id)}/cancel`));
export const listAdminPlans=(slug:string)=>cmsGet<{items:Plan[]}>(p(`admin/sites/${e(slug)}/subscriptions/plans`));
export const upsertAdminPlan=(slug:string,body:unknown)=>cmsSend<unknown>('POST',p(`admin/sites/${e(slug)}/subscriptions/plans`),body);
export const listAdminSubscriptions=(slug:string)=>cmsGet<{items:{id:string;status:string;planName?:string}[]}>(p(`admin/sites/${e(slug)}/subscriptions`));
