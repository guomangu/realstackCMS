export class WebhookPortalStore {
 private topics:any[]=[];private deliveries:any[]=[]
 async listTopics(siteId:string){return this.topics.filter(x=>x.siteId===siteId)}
 async createTopic(input:any){const x={...input,id:input.id||crypto.randomUUID()};this.topics.push(x);return x}
 async listDeliveries(topicId:string){return this.deliveries.filter(x=>x.topicId===topicId)}
 async recordDelivery(input:any){const x={...input,id:input.id||crypto.randomUUID(),status:input.status||'pending',attempts:0};this.deliveries.push(x);return x}
 async replayDelivery(id:string){const x=this.deliveries.find(x=>x.id===id);if(!x)return null;x.attempts++;x.status='pending';return x}
}
