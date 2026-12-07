import{eq,and}from'drizzle-orm';import{cmsGalleries,cmsGalleryItems}from'../../db/schema-galleries.js';import type{GalleryStore,Gallery,GalleryItem}from'./gallery-store.js'
export class PgGalleryStore implements GalleryStore{
 constructor(private db:any){}
 async listGalleries(s:string):Promise<Gallery[]>{return this.db.select().from(cmsGalleries).where(eq(cmsGalleries.siteId,s))}
 async upsertGallery(g:Gallery):Promise<Gallery>{const x=await this.db.select().from(cmsGalleries).where(and(eq(cmsGalleries.siteId,g.siteId),eq(cmsGalleries.slug,g.slug)));if(x[0])return(await this.db.update(cmsGalleries).set(g).where(eq(cmsGalleries.id,x[0].id)).returning())[0];return(await this.db.insert(cmsGalleries).values(g).returning())[0]}
 async addItem(i:GalleryItem):Promise<GalleryItem>{return(await this.db.insert(cmsGalleryItems).values(i).returning())[0]}
 async listItems(s:string,id:string):Promise<GalleryItem[]>{return this.db.select().from(cmsGalleryItems).where(and(eq(cmsGalleryItems.siteId,s),eq(cmsGalleryItems.galleryId,id))).orderBy(cmsGalleryItems.sortOrder)}
}
