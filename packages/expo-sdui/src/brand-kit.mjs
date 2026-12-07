export const normalizeBrandKit=(value)=>{if(!value||typeof value!=='object')return [];return Array.isArray(value)?value.filter(Boolean):value.items||value.posts||value.rows||[]}
