import { randomUUID } from 'node:crypto'
export type BookingServiceRecord={id:string;siteId:string;slug:string;title:string;durationMinutes:number;capacity:number;status:'draft'|'published'}
export type BookingRecord={id:string;siteId:string;serviceId:string;slotStart:Date;slotEnd:Date;customerName:string;customerEmail:string;cancelToken:string;status:'confirmed'|'cancelled'}
export interface BookingStore{listServices(siteId:string):Promise<BookingServiceRecord[]>;upsertService(s:BookingServiceRecord):Promise<BookingServiceRecord>;getAvailability(siteId:string,serviceId:string,start:Date,end:Date):Promise<number>;createBooking(b:BookingRecord):Promise<BookingRecord>;cancelByToken(token:string):Promise<boolean>;listBookings(siteId:string):Promise<BookingRecord[]>;updateStatus(siteId:string,id:string,status:BookingRecord['status']):Promise<BookingRecord|null>}
export class InMemoryBookingStore implements BookingStore{
 services:BookingServiceRecord[]=[];bookings:BookingRecord[]=[]
 async listServices(s:string){return this.services.filter(x=>x.siteId===s)}
 async upsertService(s:BookingServiceRecord){this.services=this.services.filter(x=>x.siteId!==s.siteId||x.slug!==s.slug);this.services.push(s);return s}
 async getAvailability(siteId:string,serviceId:string,start:Date,end:Date){const s=this.services.find(x=>x.siteId===siteId&&x.id===serviceId);if(!s)return 0;const overlapping=this.bookings.filter(b=>b.siteId===siteId&&b.serviceId===serviceId&&b.status==='confirmed'&&b.slotStart<end&&b.slotEnd>start).length;return Math.max(0,s.capacity-overlapping)}
 async createBooking(b:BookingRecord){if((await this.getAvailability(b.siteId,b.serviceId,b.slotStart,b.slotEnd))<1)throw Error('Slot unavailable');const v={...b,id:b.id||randomUUID(),cancelToken:b.cancelToken||randomUUID(),status:'confirmed' as const};this.bookings.push(v);return v}
 async cancelByToken(t:string){const b=this.bookings.find(x=>x.cancelToken===t);if(!b)return false;b.status='cancelled';return true}
 async listBookings(s:string){return this.bookings.filter(x=>x.siteId===s)}
 async updateStatus(s:string,id:string,status:BookingRecord['status']){const b=this.bookings.find(x=>x.siteId===s&&x.id===id);if(b)b.status=status;return b??null}
}
