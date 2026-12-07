import{cmsGet,cmsSend}from'./client-base';const e=encodeURIComponent,p=(x:string)=>`/api/v1/${x}`;
export type FeedbackItem={id:string;title:string;votes:number;status?:string};
export const listPublicFeedback=(s:string)=>cmsGet<{items:FeedbackItem[]}>(p(`render/${e(s)}/feedback`));
export const createPublicFeedback=(s:string,b:unknown)=>cmsSend<FeedbackItem>('POST',p(`render/${e(s)}/feedback`),b);
export const votePublicFeedback=(s:string,id:string)=>cmsSend<unknown>('POST',p(`render/${e(s)}/feedback/${e(id)}/votes`));
export const listAdminFeedback=(s:string)=>cmsGet<{items:FeedbackItem[]}>(p(`admin/sites/${e(s)}/feedback`));
export const createAdminFeedback=(s:string,b:unknown)=>cmsSend<FeedbackItem>('POST',p(`admin/sites/${e(s)}/feedback`),b);
export const updateAdminFeedbackStatus=(s:string,id:string,status:string)=>cmsSend<unknown>('PATCH',p(`admin/sites/${e(s)}/feedback/${e(id)}`),{status});
