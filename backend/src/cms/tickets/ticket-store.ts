import {randomUUID} from 'node:crypto'
export type Ticket={id:string;siteId:string;ticketNumber:string;customerEmail:string;subject:string;priority:'low'|'normal'|'high'|'urgent';status:'open'|'in_progress'|'resolved'|'closed';accessToken:string;createdAt?:Date;updatedAt?:Date}
export type TicketMessage={id:string;siteId:string;ticketId:string;senderType:'customer'|'agent';body:string;createdAt?:Date}
export interface TicketStore{createTicket(t:Ticket):Promise<Ticket>;getTicketByToken(token:string):Promise<Ticket|null>;getTicketById(siteId:string,id:string):Promise<Ticket|null>;addMessage(m:TicketMessage):Promise<TicketMessage>;listTickets(siteId:string):Promise<Ticket[]>;updateStatus(siteId:string,id:string,status:Ticket['status']):Promise<Ticket|null>}
export class InMemoryTicketStore implements TicketStore{
 tickets:Ticket[]=[];messages:TicketMessage[]=[]
 async createTicket(t:Ticket){const x={...t,id:t.id||randomUUID(),accessToken:t.accessToken||randomUUID(),status:'open' as const,createdAt:new Date(),updatedAt:new Date()};this.tickets.push(x);return x}
 async getTicketByToken(t:string){return this.tickets.find(x=>x.accessToken===t)??null}
 async getTicketById(s:string,id:string){return this.tickets.find(t=>t.siteId===s&&t.id===id)??null}
 async addMessage(m:TicketMessage){if(!this.tickets.some(t=>t.id===m.ticketId&&t.siteId===m.siteId))throw Error('TICKET_NOT_FOUND');const x={...m,id:m.id||randomUUID(),createdAt:new Date()};this.messages.push(x);return x}
 async listTickets(s:string){return this.tickets.filter(x=>x.siteId===s)}
 async updateStatus(s:string,id:string,status:Ticket['status']){const t=this.tickets.find(x=>x.siteId===s&&x.id===id);if(t){t.status=status;t.updatedAt=new Date()}return t??null}
}
