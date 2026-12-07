export class BrandKitStore {
 private kits=new Map<string,any>()
 async getKit(siteId:string){return this.kits.get(siteId)||null}
 async upsertKit(siteId:string,kit:any){const next={...kit,siteId};this.kits.set(siteId,next);return next}
 async renderCss(siteId:string){const kit=await this.getKit(siteId);if(!kit)return '';const props={...(kit.colors||{}),...(kit.fonts||{})};return ':root {'+Object.entries(props).filter(([k,v])=>/^[-a-zA-Z0-9]+$/.test(k)&&typeof v==='string'&&!/[{};<>]/.test(v)).map(([k,v])=>`--${k}: ${v};`).join('')+'}'}
}
