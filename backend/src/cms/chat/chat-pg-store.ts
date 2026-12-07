import{eq,and,asc}from'drizzle-orm';import{cmsChatRooms,cmsChatMessages}from'../../db/schema-chat.js';import type{ChatStore,ChatRoom,ChatMessage}from'./chat-store.js'
export class PgChatStore implements ChatStore{
 constructor(private db:any){}
 async listRooms(s:string):Promise<ChatRoom[]>{return this.db.select().from(cmsChatRooms).where(eq(cmsChatRooms.siteId,s))}
 async upsertRoom(r:ChatRoom):Promise<ChatRoom>{const x=await this.db.select().from(cmsChatRooms).where(and(eq(cmsChatRooms.siteId,r.siteId),eq(cmsChatRooms.slug,r.slug)));if(x[0])return(await this.db.update(cmsChatRooms).set(r).where(eq(cmsChatRooms.id,x[0].id)).returning())[0];return(await this.db.insert(cmsChatRooms).values(r).returning())[0]}
 async closeRoom(s:string,id:string):Promise<ChatRoom|null>{return(await this.db.update(cmsChatRooms).set({status:'closed'}).where(and(eq(cmsChatRooms.siteId,s),eq(cmsChatRooms.id,id))).returning())[0]??null}
 async postMessage(m:ChatMessage):Promise<ChatMessage>{const r=(await this.db.select().from(cmsChatRooms).where(and(eq(cmsChatRooms.siteId,m.siteId),eq(cmsChatRooms.id,m.roomId),eq(cmsChatRooms.status,'open'))))[0];if(!r)throw Error('Chat room closed');return(await this.db.insert(cmsChatMessages).values(m).returning())[0]}
 async listMessages(s:string,id:string):Promise<ChatMessage[]>{return this.db.select().from(cmsChatMessages).where(and(eq(cmsChatMessages.siteId,s),eq(cmsChatMessages.roomId,id))).orderBy(asc(cmsChatMessages.createdAt))}
}
