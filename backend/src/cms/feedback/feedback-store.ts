export class FeedbackStore {
 private posts:any[]=[];private votes=new Set<string>()
 async listPosts(siteId:string){return this.posts.filter(x=>x.siteId===siteId)}
 async createPost(input:any){const post={...input,id:input.id||crypto.randomUUID(),status:input.status||'open',votes:0};this.posts.push(post);return post}
 async updateStatus(id:string,status:string){const p=this.posts.find(x=>x.id===id);if(!p)return null;p.status=status;return p}
 async removePost(id:string){const n=this.posts.length;this.posts=this.posts.filter(x=>x.id!==id);return n!==this.posts.length}
 async toggleVote(id:string,voter:string){const key=id+':'+voter,p=this.posts.find(x=>x.id===id);if(!p)return false;if(this.votes.has(key)){this.votes.delete(key);p.votes=Math.max(0,p.votes-1);return false}this.votes.add(key);p.votes++;return true}
}
