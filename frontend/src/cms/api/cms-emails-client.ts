import{cmsGet,cmsSend}from'./client-base';const e=encodeURIComponent,p=(x:string)=>`/api/v1/${x}`;
export type EmailCampaign={id:string;subject:string;status:string};
export const listEmailCampaigns=(s:string)=>cmsGet<{items:EmailCampaign[]}>(p(`admin/sites/${e(s)}/emails/campaigns`));
export const createEmailCampaign=(s:string,b:unknown)=>cmsSend<EmailCampaign>('POST',p(`admin/sites/${e(s)}/emails/campaigns`),b);
export const sendEmailCampaign=(s:string,id:string)=>cmsSend<unknown>('POST',p(`admin/sites/${e(s)}/emails/campaigns/${e(id)}/send`));
