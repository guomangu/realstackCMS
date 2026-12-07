import{cmsGet,cmsSend}from'./client-base';const e=encodeURIComponent,p=(x:string)=>`/api/v1/${x}`;
export type Question={id:string;title:string;body:string;answers?:{id:string;body:string}[]};
export const listPublicQuestions=(s:string)=>cmsGet<{items:Question[]}>(p(`render/${e(s)}/qa/questions`));
export const askPublicQuestion=(s:string,b:unknown)=>cmsSend<Question>('POST',p(`render/${e(s)}/qa/questions`),b);
export const answerPublicQuestion=(s:string,id:string,b:unknown)=>cmsSend<unknown>('POST',p(`render/${e(s)}/qa/questions/${e(id)}/answers`),b);
export const listAdminQuestions=(s:string)=>cmsGet<{items:Question[]}>(p(`admin/sites/${e(s)}/qa/questions`));
export const moderateAdminQuestion=(s:string,id:string,status:string)=>cmsSend<unknown>('PATCH',p(`admin/sites/${e(s)}/qa/questions/${e(id)}`),{status});
