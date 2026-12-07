import{eq,and}from'drizzle-orm';import{randomUUID}from'node:crypto';import{cmsQuotes}from'../../db/schema-quotes.js';import type{QuoteStore,Quote}from'./quote-store.js'
export class PgQuoteStore implements QuoteStore{
 constructor(private db:any){}
 async createQuote(q:Quote):Promise<Quote>{return(await this.db.insert(cmsQuotes).values({...q,acceptToken:q.acceptToken||randomUUID()}).returning())[0]}
 async listQuotes(s:string):Promise<Quote[]>{return this.db.select().from(cmsQuotes).where(eq(cmsQuotes.siteId,s))}
 async updateQuoteStatus(s:string,id:string,status:Quote['status']):Promise<Quote|null>{return(await this.db.update(cmsQuotes).set({status}).where(and(eq(cmsQuotes.siteId,s),eq(cmsQuotes.id,id))).returning())[0]??null}
 async acceptByToken(t:string):Promise<Quote|null>{return(await this.db.update(cmsQuotes).set({status:'accepted'}).where(eq(cmsQuotes.acceptToken,t)).returning())[0]??null}
}
