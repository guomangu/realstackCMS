import{cmsGet,cmsSend}from'./client-base';const e=encodeURIComponent,p=(x:string)=>`/api/v1/${x}`;
export type ChatMessage={id:string;body:string;author?:string};
export const listPublicChatMessages=(s:string,room='general',signal?:AbortSignal)=>cmsGet<{items:ChatMessage[]}>(p(`render/${e(s)}/chat?room=${e(room)}`),signal);
export const sendPublicChatMessage=(s:string,b:unknown,signal?:AbortSignal)=>cmsSend<ChatMessage>('POST',p(`render/${e(s)}/chat/messages`),b,signal);
export const listAdminChatRooms=(s:string)=>cmsGet<{items:{id:string;name:string}[]}>(p(`admin/sites/${e(s)}/chat/rooms`));
export const moderateAdminChatMessage=(s:string,id:string,status:string)=>cmsSend<unknown>('PATCH',p(`admin/sites/${e(s)}/chat/messages/${e(id)}`),{status});
