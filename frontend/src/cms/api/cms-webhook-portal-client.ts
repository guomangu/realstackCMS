import{cmsGet,cmsSend}from'./client-base';const e=encodeURIComponent,p=(x:string)=>`/api/v1/${x}`;
export type WebhookDelivery={id:string;status:string;event?:string;createdAt?:string};export type WebhookEndpoint={id:string;url:string;enabled:boolean};
export const listAdminWebhookEndpoints=(s:string)=>cmsGet<{items:WebhookEndpoint[]}>(p(`admin/sites/${e(s)}/webhook-portal/endpoints`));
export const upsertAdminWebhookEndpoint=(s:string,b:unknown)=>cmsSend<WebhookEndpoint>('POST',p(`admin/sites/${e(s)}/webhook-portal/endpoints`),b);
export const listAdminWebhookDeliveries=(s:string)=>cmsGet<{items:WebhookDelivery[]}>(p(`admin/sites/${e(s)}/webhook-portal/deliveries`));
export const getPublicWebhookStatus=(s:string)=>cmsGet<{endpoints:WebhookEndpoint[];deliveries:WebhookDelivery[]}>(p(`render/${e(s)}/webhook-portal/status`));
export const replayAdminWebhookDelivery=(s:string,id:string)=>cmsSend<unknown>('POST',p(`admin/sites/${e(s)}/webhook-portal/deliveries/${e(id)}/replay`));
