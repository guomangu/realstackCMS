import {eq,and} from 'drizzle-orm';import {randomUUID} from 'node:crypto';import {cmsTickets,cmsTicketMessages} from '../../db/schema-tickets.js';import type {TicketStore,Ticket,TicketMessage} from './ticket-store.js'
export class PgTicketStore implements TicketStore{
 constructor(private db:any){}
 async createTicket(t:Ticket):Promise<Ticket>{return(await this.db.insert(cmsTickets).values({...t,ticketNumber:t.ticketNumber||randomUUID(),accessToken:t.accessToken||randomUUID()}).returning())[0]}
 async getTicketByToken(token:string):Promise<Ticket|null>{return(await this.db.select().from(cmsTickets).where(eq(cmsTickets.accessToken,token)))[0]??null}
 async addMessage(m:TicketMessage):Promise<TicketMessage>{return(await this.db.insert(cmsTicketMessages).values(m).returning())[0]}
 async listTickets(s:string):Promise<Ticket[]>{return this.db.select().from(cmsTickets).where(eq(cmsTickets.siteId,s))}
 async updateStatus(s:string,id:string,status:Ticket['status']):Promise<Ticket|null>{return(await this.db.update(cmsTickets).set({status,updatedAt:new Date()}).where(and(eq(cmsTickets.siteId,s),eq(cmsTickets.id,id))).returning())[0]??null}
}
