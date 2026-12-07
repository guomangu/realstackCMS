export type GeoLocation={id:string;name:string;category:string;latitude:number;longitude:number;public:boolean;[key:string]:any}
export class GeoLocatorStore {
 private rows:GeoLocation[]=[]
 async list(){return [...this.rows]}
 async create(input:GeoLocation){const row={...input,id:input.id||crypto.randomUUID()};this.rows.push(row);return row}
 async update(id:string,patch:Partial<GeoLocation>){const i=this.rows.findIndex(x=>x.id===id);if(i<0)return null;return this.rows[i]={...this.rows[i],...patch,id}}
 async remove(id:string){const n=this.rows.length;this.rows=this.rows.filter(x=>x.id!==id);return n!==this.rows.length}
 async searchPublic(lat:number,lng:number,radiusKm:number,category?:string){return this.rows.filter(x=>x.public&&(!category||x.category===category)&&distance(lat,lng,x.latitude,x.longitude)<=radiusKm).sort((a,b)=>distance(lat,lng,a.latitude,a.longitude)-distance(lat,lng,b.latitude,b.longitude))}
}
export const distance=(a:number,b:number,c:number,d:number)=>{const r=Math.PI/180,x=(c-a)*r,y=(d-b)*r;const h=Math.sin(x/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin(y/2)**2;return 6371*2*Math.atan2(Math.sqrt(h),Math.sqrt(1-h))}
