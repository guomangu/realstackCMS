export class OnboardingStore {
 private tours:any[]=[];private progress=new Map<string,number>()
 async listTours(siteId:string){return this.tours.filter(x=>x.siteId===siteId)}
 async createTour(input:any){const x={...input,id:input.id||crypto.randomUUID()};this.tours.push(x);return x}
 async updateTour(id:string,patch:any){const i=this.tours.findIndex(x=>x.id===id);if(i<0)return null;return this.tours[i]={...this.tours[i],...patch,id}}
 async deleteTour(id:string){const n=this.tours.length;this.tours=this.tours.filter(x=>x.id!==id);return n!==this.tours.length}
 async getProgress(tourId:string,subject:string){return this.progress.get(tourId+':'+subject)||0}
 async advanceStep(tourId:string,subject:string){const key=tourId+':'+subject,next=(this.progress.get(key)||0)+1;this.progress.set(key,next);return next}
}
