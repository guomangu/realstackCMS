import{randomUUID}from'node:crypto'
export type Gallery={id:string;siteId:string;slug:string;title:string;description?:string|null;status:'draft'|'published'}
export type GalleryItem={id:string;siteId:string;galleryId:string;mediaUrl:string;caption?:string|null;sortOrder:number}
export interface GalleryStore{listGalleries(siteId:string):Promise<Gallery[]>;upsertGallery(g:Gallery):Promise<Gallery>;addItem(i:GalleryItem):Promise<GalleryItem>;listItems(siteId:string,galleryId:string):Promise<GalleryItem[]>}
export class InMemoryGalleryStore implements GalleryStore{
 galleries:Gallery[]=[];items:GalleryItem[]=[]
 async listGalleries(s:string){return this.galleries.filter(x=>x.siteId===s)}
 async upsertGallery(g:Gallery){this.galleries=this.galleries.filter(x=>x.siteId!==g.siteId||x.slug!==g.slug);this.galleries.push(g);return g}
 async addItem(i:GalleryItem){if(!this.galleries.some(g=>g.siteId===i.siteId&&g.id===i.galleryId))throw Error('Gallery not found');const x={...i,id:i.id||randomUUID()};this.items.push(x);return x}
 async listItems(s:string,id:string){return this.items.filter(x=>x.siteId===s&&x.galleryId===id).sort((a,b)=>a.sortOrder-b.sortOrder)}
}
