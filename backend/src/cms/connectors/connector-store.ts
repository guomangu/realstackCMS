import { randomUUID } from 'node:crypto'
import { isIP } from 'node:net'
import { lookup } from 'node:dns/promises'
export type ConnectorRecord={id:string;siteId:string;name:string;kind:'rss'|'json_feed'|'markdown_url'|'webhook_pull';sourceUrl:string;targetEntityUid:string;active:boolean}
export type ImportRunRecord={id:string;siteId:string;connectorId:string;status:'success'|'failed';itemsImported:number;itemsSkipped:number;error?:string|null}
export type FederatedItem={externalId:string;payload:Record<string,unknown>}
export async function assertSafeConnectorUrl(value:string){const u=new URL(value),h=u.hostname.toLowerCase().replace(/^\[|\]$/g,'');if(!['http:','https:'].includes(u.protocol)||u.username||u.password||h==='localhost'||h.endsWith('.localhost')||h==='metadata.google.internal')throw Error('Unsafe connector URL');const addresses=isIP(h)?[{address:h}]:await lookup(h,{all:true});if(!addresses.length||addresses.some(({address})=>{const a=address.toLowerCase();return a==='::1'||a==='0.0.0.0'||a.startsWith('fc')||a.startsWith('fd')||a.startsWith('fe80')||a.startsWith('::ffff:127.')||a.startsWith('::ffff:10.')||a.startsWith('::ffff:192.168.')||a.startsWith('::ffff:169.254.')||a.startsWith('::ffff:172.')||(/^10\.|^127\.|^169\.254\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\./.test(a))}))throw Error('Unsafe connector URL');return u.href}
export interface ConnectorStore{listConnectors(siteId:string):Promise<ConnectorRecord[]>;upsertConnector(c:ConnectorRecord):Promise<ConnectorRecord>;runImport(siteId:string,id:string,load:(url:string)=>Promise<FederatedItem[]>):Promise<ImportRunRecord>;listRuns(siteId:string):Promise<ImportRunRecord[]>;listFederatedItems(siteId:string,id:string):Promise<FederatedItem[]>}
export class InMemoryConnectorStore implements ConnectorStore{
 connectors:ConnectorRecord[]=[];runs:ImportRunRecord[]=[];items=new Map<string,FederatedItem[]>()
 async listConnectors(s:string){return this.connectors.filter(x=>x.siteId===s)}
 async upsertConnector(c:ConnectorRecord){this.connectors=this.connectors.filter(x=>x.id!==c.id);this.connectors.push(c);return c}
 async runImport(siteId:string,id:string,load:(url:string)=>Promise<FederatedItem[]>){const c=this.connectors.find(x=>x.siteId===siteId&&x.id===id&&x.active);if(!c)throw Error('Connector unavailable');const run:ImportRunRecord={id:randomUUID(),siteId,connectorId:id,status:'success',itemsImported:0,itemsSkipped:0};try{const url=await assertSafeConnectorUrl(c.sourceUrl),current=this.items.get(id)||[],seen=new Set(current.map(x=>x.externalId));for(const item of await load(url)){if(!item.externalId||seen.has(item.externalId)){run.itemsSkipped++;continue}seen.add(item.externalId);current.push(item);run.itemsImported++}this.items.set(id,current)}catch(e){run.status='failed';run.error=String(e)}this.runs.push(run);return run}
 async listRuns(s:string){return this.runs.filter(r=>r.siteId===s)}
 async listFederatedItems(s:string,id:string){return this.connectors.find(c=>c.id===id&&c.siteId===s)?this.items.get(id)||[]:[]}
}
