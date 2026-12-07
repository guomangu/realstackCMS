import { eq, and, lt, gt, ne, sql } from 'drizzle-orm'
import { cmsBookingServices,cmsBookings } from '../../db/schema-bookings.js'
import type { BookingStore,BookingRecord,BookingServiceRecord } from './booking-store.js'
export class PgBookingStore implements BookingStore{
 constructor(private db:any){}
 async listServices(siteId:string):Promise<BookingServiceRecord[]>{return this.db.select().from(cmsBookingServices).where(eq(cmsBookingServices.siteId,siteId))}
 async upsertService(s:BookingServiceRecord):Promise<BookingServiceRecord>{const old=await this.db.select().from(cmsBookingServices).where(and(eq(cmsBookingServices.siteId,s.siteId),eq(cmsBookingServices.slug,s.slug)));if(old[0])return(await this.db.update(cmsBookingServices).set(s).where(eq(cmsBookingServices.id,old[0].id)).returning())[0];return(await this.db.insert(cmsBookingServices).values(s).returning())[0]}
 async getAvailability(siteId:string,serviceId:string,start:Date,end:Date){const s=(await this.db.select().from(cmsBookingServices).where(and(eq(cmsBookingServices.siteId,siteId),eq(cmsBookingServices.id,serviceId))))[0];if(!s)return 0;const n=await this.db.select({count:sql<number>`count(*)`}).from(cmsBookings).where(and(eq(cmsBookings.siteId,siteId),eq(cmsBookings.serviceId,serviceId),eq(cmsBookings.status,'confirmed'),lt(cmsBookings.slotStart,end),gt(cmsBookings.slotEnd,start)));return Math.max(0,s.capacity-Number(n[0]?.count||0))}
 async createBooking(b:BookingRecord):Promise<BookingRecord>{return this.db.transaction(async(tx:any)=>{await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${b.siteId+':'+b.serviceId}))`);const availability=await new PgBookingStore(tx).getAvailability(b.siteId,b.serviceId,b.slotStart,b.slotEnd);if(availability<1)throw Error('Slot unavailable');return(await tx.insert(cmsBookings).values({...b,status:'confirmed'}).returning())[0]})}
 async cancelByToken(t:string){return(await this.db.update(cmsBookings).set({status:'cancelled'}).where(eq(cmsBookings.cancelToken,t)).returning()).length>0}
 async listBookings(s:string):Promise<BookingRecord[]>{return this.db.select().from(cmsBookings).where(eq(cmsBookings.siteId,s))}
 async updateStatus(s:string,id:string,status:BookingRecord['status']):Promise<BookingRecord|null>{return(await this.db.update(cmsBookings).set({status}).where(and(eq(cmsBookings.siteId,s),eq(cmsBookings.id,id))).returning())[0]??null}
}
