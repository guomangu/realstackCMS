import{cmsGet,cmsSend}from'./client-base';const e=encodeURIComponent,p=(x:string)=>`/api/v1/${x}`;
export type Tour={id:string;title:string;steps:{title:string;body?:string}[]};
export const getPublicOnboardingTour=(s:string)=>cmsGet<Tour>(p(`render/${e(s)}/onboarding`));
export const completePublicOnboarding=(s:string,b:unknown)=>cmsSend<unknown>('POST',p(`render/${e(s)}/onboarding/complete`),b);
export const getAdminOnboardingTour=(s:string)=>cmsGet<Tour>(p(`admin/sites/${e(s)}/onboarding`));
export const updateAdminOnboardingTour=(s:string,b:unknown)=>cmsSend<Tour>('PUT',p(`admin/sites/${e(s)}/onboarding`),b);
