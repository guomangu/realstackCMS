import{randomUUID}from'node:crypto'
export type ChatRoom={id:string;siteId:string;slug:string;title:string;status:'open'|'closed'}
export type ChatMessage={id:string;siteId:string;roomId:string;senderName:string;body:string;createdAt?:Date}
export interface ChatStore{listRooms(siteId:string):Promise<ChatRoom[]>;upsertRoom(r:ChatRoom):Promise<ChatRoom>;closeRoom(siteId:string,id:string):Promise<ChatRoom|null>;postMessage(m:ChatMessage):Promise<ChatMessage>;listMessages(siteId:string,roomId:string):Promise<ChatMessage[]>}
export class InMemoryChatStore implements ChatStore{
 rooms:ChatRoom[]=[];messages:ChatMessage[]=[]
 async listRooms(s:string){return this.rooms.filter(x=>x.siteId===s)}
 async upsertRoom(r:ChatRoom){const x={...r,id:r.id||randomUUID()};this.rooms=this.rooms.filter(a=>a.siteId!==x.siteId||a.slug!==x.slug);this.rooms.push(x);return x}
 async closeRoom(s:string,id:string){const r=this.rooms.find(x=>x.siteId===s&&x.id===id);if(r)r.status='closed';return r??null}
 async postMessage(m:ChatMessage){const r=this.rooms.find(x=>x.siteId===m.siteId&&x.id===m.roomId);if(!r||r.status!=='open')throw Error('Chat room closed');const x={...m,id:m.id||randomUUID(),createdAt:new Date()};this.messages.push(x);return x}
 async listMessages(s:string,id:string){return this.messages.filter(x=>x.siteId===s&&x.roomId===id).sort((a,b)=>(a.createdAt?.getTime()||0)-(b.createdAt?.getTime()||0))}
}
