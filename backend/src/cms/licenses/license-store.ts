import{createHash,randomBytes}from'node:crypto'
export type License={id:string;siteId:string;name:string;keyHash:string;maxActivations:number;activations:number;expiresAt?:Date|null;revoked:boolean}
export type SafeLicense=Omit<License,'keyHash'>
export interface LicenseStore{createLicense(siteId:string,name:string,maxActivations:number,expiresAt?:Date):Promise<{license:SafeLicense;key:string}>;listLicenses(siteId:string):Promise<SafeLicense[]>;activateKey(key:string):Promise<SafeLicense|null>;verifyKey(key:string):Promise<SafeLicense|null>;revokeLicense(siteId:string,id:string):Promise<boolean>}
const hash=(k:string)=>createHash('sha256').update(k).digest('hex'),safe=({keyHash,...x}:License):SafeLicense=>x
export class InMemoryLicenseStore implements LicenseStore{
 licenses:License[]=[]
 async createLicense(siteId:string,name:string,maxActivations:number,expiresAt?:Date){const key=`lic_${randomBytes(24).toString('hex')}`,l:License={id:randomBytes(16).toString('hex'),siteId,name,keyHash:hash(key),maxActivations:Math.max(1,maxActivations),activations:0,expiresAt,revoked:false};this.licenses.push(l);return{license:safe(l),key}}
 async listLicenses(s:string){return this.licenses.filter(x=>x.siteId===s).map(safe)}
 private valid(k:string){const l=this.licenses.find(x=>x.keyHash===hash(k));return l&&!l.revoked&&(!l.expiresAt||l.expiresAt>new Date())?l:null}
 async activateKey(k:string){const l=this.valid(k);if(!l||l.activations>=l.maxActivations)return null;l.activations++;return safe(l)}
 async verifyKey(k:string){const l=this.valid(k);return l&&l.activations<l.maxActivations?safe(l):null}
 async revokeLicense(s:string,id:string){const l=this.licenses.find(x=>x.siteId===s&&x.id===id);if(l)l.revoked=true;return!!l}
}
