import{randomUUID}from'node:crypto'
export type Quote={id:string;siteId:string;quoteNumber:string;customerEmail:string;items:unknown[];totalCents:number;status:'draft'|'sent'|'accepted'|'rejected';acceptToken:string}
export interface QuoteStore{createQuote(q:Quote):Promise<Quote>;listQuotes(siteId:string):Promise<Quote[]>;updateQuoteStatus(siteId:string,id:string,status:Quote['status']):Promise<Quote|null>;acceptByToken(token:string):Promise<Quote|null>}
export class InMemoryQuoteStore implements QuoteStore{
 quotes:Quote[]=[]
 async createQuote(q:Quote){const v={...q,id:q.id||randomUUID(),acceptToken:q.acceptToken||randomUUID()};this.quotes.push(v);return v}
 async listQuotes(s:string){return this.quotes.filter(q=>q.siteId===s)}
 async updateQuoteStatus(s:string,id:string,status:Quote['status']){const q=this.quotes.find(x=>x.siteId===s&&x.id===id);if(q)q.status=status;return q??null}
 async acceptByToken(t:string){const q=this.quotes.find(x=>x.acceptToken===t);if(q)q.status='accepted';return q??null}
}
