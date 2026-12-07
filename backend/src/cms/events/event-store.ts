import {randomUUID} from 'node:crypto'
export type Poll={id:string;siteId:string;slug:string;question:string;options:string[];votes:number[];active:boolean}
export type EventRecord={id:string;siteId:string;slug:string;title:string;startsAt:Date;location?:string|null;capacity?:number|null;status:'draft'|'published'}
export type EventRsvp={id:string;siteId:string;eventId:string;attendeeName:string;attendeeEmail:string;rsvpCode:string;status:'confirmed'|'cancelled'}
export interface EventStore{listPolls(siteId:string):Promise<Poll[]>;upsertPoll(p:Poll):Promise<Poll>;votePoll(siteId:string,id:string,voterHash:string,index:number):Promise<Poll>;listEvents(siteId:string):Promise<EventRecord[]>;upsertEvent(e:EventRecord):Promise<EventRecord>;rsvpEvent(r:EventRsvp):Promise<EventRsvp>;listRsvps(siteId:string,eventId:string):Promise<EventRsvp[]>}
export class InMemoryEventStore implements EventStore{
 polls:Poll[]=[];events:EventRecord[]=[];rsvps:EventRsvp[]=[];voters=new Set<string>()
 async listPolls(s:string){return this.polls.filter(x=>x.siteId===s)}
 async upsertPoll(p:Poll){this.polls=this.polls.filter(x=>x.siteId!==p.siteId||x.slug!==p.slug);this.polls.push(p);return p}
 async votePoll(s:string,id:string,voterHash:string,index:number){const p=this.polls.find(x=>x.siteId===s&&x.id===id&&x.active);if(!p||index<0||index>=p.options.length)throw Error('Poll unavailable');const k=`${id}:${voterHash}`;if(this.voters.has(k))throw Error('Already voted');this.voters.add(k);p.votes[index]=(p.votes[index]||0)+1;return p}
 async listEvents(s:string){return this.events.filter(x=>x.siteId===s)}
 async upsertEvent(e:EventRecord){this.events=this.events.filter(x=>x.siteId!==e.siteId||x.slug!==e.slug);this.events.push(e);return e}
 async rsvpEvent(r:EventRsvp){const e=this.events.find(x=>x.siteId===r.siteId&&x.id===r.eventId&&x.status==='published');if(!e)throw Error('Event unavailable');if(e.capacity&&this.rsvps.filter(x=>x.eventId===e.id&&x.status==='confirmed').length>=e.capacity)throw Error('Event full');const x={...r,id:r.id||randomUUID(),rsvpCode:r.rsvpCode||randomUUID(),status:'confirmed' as const};this.rsvps.push(x);return x}
 async listRsvps(s:string,id:string){return this.rsvps.filter(x=>x.siteId===s&&x.eventId===id)}
}
