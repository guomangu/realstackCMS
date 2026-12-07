import{cmsGet,cmsSend}from'./client-base';const e=encodeURIComponent,p=(x:string)=>`/api/v1/${x}`;
export type Fundraiser={id:string;title:string;description?:string;goalCents:number;raisedCents:number};
export const listPublicFundraisers=(s:string)=>cmsGet<{items:Fundraiser[]}>(p(`render/${e(s)}/fundraisers`));
export const pledgePublicFundraiser=(s:string,id:string,b:unknown)=>cmsSend<unknown>('POST',p(`render/${e(s)}/fundraisers/${e(id)}/pledges`),b);
export const listAdminFundraisers=(s:string)=>cmsGet<{items:Fundraiser[]}>(p(`admin/sites/${e(s)}/fundraisers`));
export const upsertAdminFundraiser=(s:string,b:unknown)=>cmsSend<Fundraiser>('POST',p(`admin/sites/${e(s)}/fundraisers`),b);
