import{cmsGet,cmsSend}from'./client-base';const e=encodeURIComponent,p=(x:string)=>`/api/v1/${x}`;
export type EmailCampaign={id:string;slug:string;subject:string;htmlBody:string;textBody:string};
export const listEmailCampaigns=(s:string)=>cmsGet<{items:EmailCampaign[]}>(p(`admin/sites/${e(s)}/email-templates`));
export const createEmailCampaign=(s:string,b:unknown)=>cmsSend<EmailCampaign>('POST',p(`admin/sites/${e(s)}/email-templates`),b);
export const compileEmailBlocks=(s:string,blocks:unknown[])=>cmsSend<{html:string;text:string}>('POST',p(`admin/sites/${e(s)}/emails/compile-blocks`),{blocks});
export const sendEmailCampaign=(s:string,id:string,to:string)=>cmsSend<unknown>('POST',p(`admin/sites/${e(s)}/email-templates/${e(id)}/send-test`),{to});
