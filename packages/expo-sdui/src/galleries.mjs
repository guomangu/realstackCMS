export const normalizeMediaGalleryNode=(n={})=>({...n,type:'ui.media_gallery',props:{...(n.props||{})}})
export const normalizeGalleryItems=(items=[])=>items.filter(i=>i&&typeof i.mediaUrl==='string').map(i=>({...i,mediaUrl:i.mediaUrl.trim()}))
