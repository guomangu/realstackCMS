import{createHash,randomUUID}from'node:crypto'
export type Shortlink={id:string;siteId:string;code:string;targetUrl:string;utmSource?:string|null;utmCampaign?:string|null;clicks:number;active:boolean}
export interface ShortlinkStore{createShortlink(s:Shortlink):Promise<Shortlink>;listShortlinks(siteId:string):Promise<Shortlink[]>;resolveAndIncrement(siteId:string,code:string):Promise<string|null>;buildQrSvg(value:string):string}
export class InMemoryShortlinkStore implements ShortlinkStore{
 links:Shortlink[]=[]
 async createShortlink(s:Shortlink){const x={...s,id:s.id||randomUUID()};this.links.push(x);return x}
 async listShortlinks(s:string){return this.links.filter(x=>x.siteId===s)}
 async resolveAndIncrement(s:string,code:string){const l=this.links.find(x=>x.siteId===s&&x.code===code&&x.active);if(!l)return null;l.clicks++;const u=new URL(l.targetUrl);if(l.utmSource)u.searchParams.set('utm_source',l.utmSource);if(l.utmCampaign)u.searchParams.set('utm_campaign',l.utmCampaign);return u.href}
 buildQrSvg(value:string){const size=29,hash=createHash('sha256').update(value).digest('hex'),cells:string[]=[];for(let y=0;y<size;y++)for(let x=0;x<size;x++){const finder=(ox:number,oy:number)=>x>=ox&&x<ox+7&&y>=oy&&y<oy+7&&((x-ox===0||x-ox===6||y-oy===0||y-oy===6)||(x-ox>=2&&x-ox<=4&&y-oy>=2&&y-oy<=4));const dark=finder(0,0)||finder(size-7,0)||finder(0,size-7)||parseInt(hash[(x+y*size)%hash.length],16)%2===0;if(dark)cells.push(`<rect x="${x}" y="${y}" width="1" height="1"/>`)}return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" role="img"><title>${value.replace(/[&<>]/g,'')}</title><g fill="black">${cells.join('')}</g></svg>`}
}
