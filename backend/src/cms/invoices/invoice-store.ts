import{randomUUID}from'node:crypto';import{renderInvoiceHtml}from'./invoice-html.js'
export type InvoiceItem={id:string;siteId:string;invoiceId:string;description:string;quantity:number;unitPriceCents:number;amountCents:number}
export type Invoice={id:string;siteId:string;invoiceNumber:string;customerName:string;customerEmail:string;currency:string;status:string;subtotalCents:number;taxCents:number;totalCents:number;dueAt?:Date|null;paidAt?:Date|null;items:InvoiceItem[]}
export type NewInvoice=Omit<Invoice,'id'|'items'|'subtotalCents'|'totalCents'|'status'|'paidAt'|'taxCents'> & {items:Omit<InvoiceItem,'id'|'siteId'|'invoiceId'|'amountCents'>[];status?:string;taxCents?:number}
export interface InvoiceStore{list(siteId:string):Promise<Invoice[]>;getById(siteId:string,id:string):Promise<Invoice|null>;create(i:NewInvoice):Promise<Invoice>;update(siteId:string,id:string,p:Partial<Invoice>):Promise<Invoice|null>;remove(siteId:string,id:string):Promise<boolean>;markPaid(siteId:string,id:string):Promise<Invoice|null>;getPublicByNumber(siteId:string,number:string):Promise<Invoice|null>}
export class InMemoryInvoiceStore implements InvoiceStore{
 invoices:Invoice[]=[]
 async list(s:string){return this.invoices.filter(x=>x.siteId===s)}
 async getById(s:string,id:string){return this.invoices.find(x=>x.siteId===s&&x.id===id)??null}
 async create(i:NewInvoice){const id=randomUUID(),items=i.items.map(x=>({...x,id:randomUUID(),siteId:i.siteId,invoiceId:id,amountCents:x.quantity*x.unitPriceCents})),subtotalCents=items.reduce((n,x)=>n+x.amountCents,0),taxCents=i.taxCents||0,v:Invoice={...i,id,items,subtotalCents,taxCents,totalCents:subtotalCents+taxCents,status:i.status||'open'};this.invoices.push(v);return v}
 async update(s:string,id:string,p:Partial<Invoice>){const x=await this.getById(s,id);if(x)Object.assign(x,p);return x}
 async remove(s:string,id:string){const n=this.invoices.length;this.invoices=this.invoices.filter(x=>x.siteId!==s||x.id!==id);return this.invoices.length<n}
 async markPaid(s:string,id:string){return this.update(s,id,{status:'paid',paidAt:new Date()})}
 async getPublicByNumber(s:string,n:string){return this.invoices.find(x=>x.siteId===s&&x.invoiceNumber===n)??null}
 renderHtml(i:Invoice){return renderInvoiceHtml(i)}
}
